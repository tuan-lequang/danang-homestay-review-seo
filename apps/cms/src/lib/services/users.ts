import { getDb, hashPassword, posts, users, verifyPassword, type Database } from '@danang/db';
import { USER_ROLES, type UserRole } from '@danang/shared';
import { and, asc, count, eq } from 'drizzle-orm';
import { z } from 'zod';
import type { SessionUser } from '../auth/guards';
import { formatZodError, isPgUniqueViolation } from '../http';
import { CmsServiceError } from './posts';

export interface SafeUserRecord {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  isActive: boolean;
  postCount: number;
  createdAt: string;
  updatedAt: string;
}

const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Họ tên tối thiểu 2 ký tự')
    .max(120, 'Họ tên không vượt quá 120 ký tự'),
  email: z
    .string()
    .trim()
    .email('Email không hợp lệ')
    .max(255, 'Email không vượt quá 255 ký tự')
    .transform((v) => v.toLowerCase()),
  password: z
    .string()
    .min(8, 'Mật khẩu tối thiểu 8 ký tự')
    .max(128, 'Mật khẩu không vượt quá 128 ký tự'),
  role: z.enum(USER_ROLES).default('EDITOR'),
  isActive: z.boolean().optional().default(true),
});

const updateUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Họ tên tối thiểu 2 ký tự')
    .max(120, 'Họ tên không vượt quá 120 ký tự')
    .optional(),
  role: z.enum(USER_ROLES).optional(),
  isActive: z.boolean().optional(),
  newPassword: z
    .string()
    .min(8, 'Mật khẩu mới tối thiểu 8 ký tự')
    .max(128, 'Mật khẩu mới không vượt quá 128 ký tự')
    .optional(),
});

const changeOwnPasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại'),
    newPassword: z
      .string()
      .min(8, 'Mật khẩu mới tối thiểu 8 ký tự')
      .max(128, 'Mật khẩu mới không vượt quá 128 ký tự'),
    confirmPassword: z.string().min(1, 'Vui lòng xác nhận mật khẩu mới'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Xác nhận mật khẩu mới không khớp.',
    path: ['confirmPassword'],
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    message: 'Mật khẩu mới phải khác mật khẩu hiện tại.',
    path: ['newPassword'],
  });

export function assertSafeAdminUpdate(params: {
  actorId: string;
  targetId: string;
  currentRole: UserRole;
  currentIsActive: boolean;
  nextRole: UserRole;
  nextIsActive: boolean;
  activeAdminCount: number;
}): void {
  if (params.actorId === params.targetId && !params.nextIsActive) {
    throw new CmsServiceError('Bạn không thể tự khóa tài khoản đang đăng nhập.', 400);
  }

  const wasActiveAdmin = params.currentRole === 'ADMIN' && params.currentIsActive;
  const staysActiveAdmin = params.nextRole === 'ADMIN' && params.nextIsActive;

  if (wasActiveAdmin && !staysActiveAdmin && params.activeAdminCount <= 1) {
    throw new CmsServiceError(
      'Hệ thống phải có ít nhất 1 tài khoản ADMIN đang hoạt động.',
      400,
    );
  }
}

export async function listUsersWithStats(db: Database = getDb()): Promise<SafeUserRecord[]> {
  const [userRows, postCounts] = await Promise.all([
    db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      })
      .from(users)
      .orderBy(asc(users.createdAt)),
    db
      .select({
        authorId: posts.authorId,
        total: count(),
      })
      .from(posts)
      .groupBy(posts.authorId),
  ]);

  const countMap = new Map<string, number>();
  for (const row of postCounts) {
    countMap.set(row.authorId, Number(row.total ?? 0));
  }

  return userRows.map((u) => ({
    id: u.id,
    email: u.email,
    name: u.name,
    role: u.role,
    isActive: u.isActive,
    postCount: countMap.get(u.id) ?? 0,
    createdAt: u.createdAt.toISOString(),
    updatedAt: u.updatedAt.toISOString(),
  }));
}

export async function createCmsUser(
  rawInput: unknown,
  db: Database = getDb(),
): Promise<SafeUserRecord> {
  const parsed = createUserSchema.safeParse(rawInput);
  if (!parsed.success) {
    const formatted = formatZodError(parsed.error);
    throw new CmsServiceError(formatted.message, 400, formatted.fieldErrors);
  }

  try {
    const [created] = await db
      .insert(users)
      .values({
        email: parsed.data.email,
        name: parsed.data.name,
        passwordHash: hashPassword(parsed.data.password),
        role: parsed.data.role,
        isActive: parsed.data.isActive,
      })
      .returning({
        id: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
        isActive: users.isActive,
        createdAt: users.createdAt,
        updatedAt: users.updatedAt,
      });

    if (!created) {
      throw new CmsServiceError('Không thể tạo tài khoản mới.', 500);
    }

    return {
      ...created,
      postCount: 0,
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString(),
    };
  } catch (error: unknown) {
    if (isPgUniqueViolation(error)) {
      throw new CmsServiceError('Email này đã được đăng ký cho tài khoản khác.', 409, {
        email: 'Email đã tồn tại.',
      });
    }
    throw error;
  }
}

export async function updateCmsUser(
  targetId: string,
  rawInput: unknown,
  actor: SessionUser,
  db: Database = getDb(),
): Promise<{ user: SafeUserRecord; passwordChanged: boolean; newPasswordHash?: string }> {
  const parsed = updateUserSchema.safeParse(rawInput);
  if (!parsed.success) {
    const formatted = formatZodError(parsed.error);
    throw new CmsServiceError(formatted.message, 400, formatted.fieldErrors);
  }

  const [existing] = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
      isActive: users.isActive,
    })
    .from(users)
    .where(eq(users.id, targetId))
    .limit(1);

  if (!existing) {
    throw new CmsServiceError('Không tìm thấy tài khoản người dùng.', 404);
  }

  const nextRole = parsed.data.role ?? existing.role;
  const nextIsActive = parsed.data.isActive ?? existing.isActive;

  const [activeAdminsRow] = await db
    .select({ total: count() })
    .from(users)
    .where(and(eq(users.role, 'ADMIN'), eq(users.isActive, true)));

  assertSafeAdminUpdate({
    actorId: actor.id,
    targetId,
    currentRole: existing.role,
    currentIsActive: existing.isActive,
    nextRole,
    nextIsActive,
    activeAdminCount: Number(activeAdminsRow?.total ?? 0),
  });

  const newPasswordHash = parsed.data.newPassword
    ? hashPassword(parsed.data.newPassword)
    : undefined;

  const [updated] = await db
    .update(users)
    .set({
      name: parsed.data.name ?? existing.name,
      role: nextRole,
      isActive: nextIsActive,
      ...(newPasswordHash ? { passwordHash: newPasswordHash } : {}),
      updatedAt: new Date(),
    })
    .where(eq(users.id, targetId))
    .returning({
      id: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
      isActive: users.isActive,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
    });

  if (!updated) {
    throw new CmsServiceError('Không thể cập nhật tài khoản.', 500);
  }

  const [postCountRow] = await db
    .select({ total: count() })
    .from(posts)
    .where(eq(posts.authorId, targetId));

  return {
    user: {
      ...updated,
      postCount: Number(postCountRow?.total ?? 0),
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    },
    passwordChanged: Boolean(newPasswordHash),
    newPasswordHash,
  };
}

export async function changeOwnPassword(
  userId: string,
  rawInput: unknown,
  db: Database = getDb(),
): Promise<{ newPasswordHash: string }> {
  const parsed = changeOwnPasswordSchema.safeParse(rawInput);
  if (!parsed.success) {
    const formatted = formatZodError(parsed.error);
    throw new CmsServiceError(formatted.message, 400, formatted.fieldErrors);
  }

  const [existing] = await db
    .select({
      id: users.id,
      passwordHash: users.passwordHash,
      isActive: users.isActive,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!existing || !existing.isActive) {
    throw new CmsServiceError('Tài khoản không hợp lệ hoặc đã bị khóa.', 401);
  }

  if (!verifyPassword(parsed.data.currentPassword, existing.passwordHash)) {
    throw new CmsServiceError('Mật khẩu hiện tại không đúng.', 400, {
      currentPassword: 'Mật khẩu hiện tại không đúng.',
    });
  }

  const newPasswordHash = hashPassword(parsed.data.newPassword);
  await db
    .update(users)
    .set({
      passwordHash: newPasswordHash,
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId));

  return { newPasswordHash };
}
