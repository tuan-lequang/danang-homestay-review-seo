import { getDb, users } from '@danang/db';
import type { UserRole } from '@danang/shared';
import { eq } from 'drizzle-orm';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import {
  SESSION_COOKIE_NAME,
  verifyPasswordVersion,
  verifySessionToken,
} from './session';

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  isActive: boolean;
}

export interface StoredAuthUser extends SessionUser {
  passwordHash: string;
}

export type CmsPermission =
  | 'posts:read'
  | 'posts:write'
  | 'posts:delete'
  | 'media:read'
  | 'media:upload'
  | 'media:delete'
  | 'categories:read'
  | 'categories:manage'
  | 'tags:read'
  | 'tags:create'
  | 'tags:manage'
  | 'users:manage'
  | 'account:password';

const EDITOR_PERMISSIONS: ReadonlySet<CmsPermission> = new Set<CmsPermission>([
  'posts:read',
  'posts:write',
  'media:read',
  'media:upload',
  'categories:read',
  'tags:read',
  'tags:create',
  'account:password',
]);

export function canPerform(role: UserRole, permission: CmsPermission): boolean {
  if (role === 'ADMIN') {
    return true;
  }
  return EDITOR_PERMISSIONS.has(permission);
}

async function defaultFindUserById(userId: string): Promise<StoredAuthUser | null> {
  const db = getDb();
  const [row] = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      role: users.role,
      isActive: users.isActive,
      passwordHash: users.passwordHash,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  return row ?? null;
}

export async function resolveSessionUser(
  token: string | undefined,
  deps: {
    findUserById?: (userId: string) => Promise<StoredAuthUser | null>;
    secret?: string;
    nowSeconds?: number;
  } = {},
): Promise<SessionUser | null> {
  if (!token) {
    return null;
  }

  const payload = verifySessionToken(token, {
    secret: deps.secret,
    nowSeconds: deps.nowSeconds,
  });
  if (!payload) {
    return null;
  }

  const findUser = deps.findUserById ?? defaultFindUserById;
  const user = await findUser(payload.sub);
  if (!user || !user.isActive) {
    return null;
  }

  if (!verifyPasswordVersion(payload.pv, user.passwordHash, deps.secret)) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    isActive: user.isActive,
  };
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return resolveSessionUser(token);
}

export async function requirePageSession(currentPath = '/posts'): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(currentPath)}`);
  }
  return user;
}

export async function requirePageAdmin(): Promise<SessionUser | null> {
  const user = await requirePageSession('/users');
  if (!canPerform(user.role, 'users:manage')) {
    return null;
  }
  return user;
}

export type ApiAuthResult =
  | { ok: true; user: SessionUser }
  | { ok: false; response: NextResponse };

export async function evaluateApiAuth(
  token: string | undefined,
  permission?: CmsPermission,
  deps?: {
    findUserById?: (userId: string) => Promise<StoredAuthUser | null>;
    secret?: string;
    nowSeconds?: number;
  },
): Promise<ApiAuthResult> {
  const user = await resolveSessionUser(token, deps);
  if (!user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng đăng nhập lại.' },
        { status: 401 },
      ),
    };
  }

  if (permission && !canPerform(user.role, permission)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Bạn không có quyền thực hiện thao tác này.' },
        { status: 403 },
      ),
    };
  }

  return { ok: true, user };
}

export async function requireApiSession(permission?: CmsPermission): Promise<ApiAuthResult> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return evaluateApiAuth(token, permission);
}

export async function requireApiAdmin(): Promise<ApiAuthResult> {
  return requireApiSession('users:manage');
}
