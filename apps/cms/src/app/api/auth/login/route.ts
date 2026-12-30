import { getDb, users, verifyPassword } from '@danang/db';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import {
  buildLoginRateLimitKey,
  checkLoginRateLimit,
  clearLoginRateLimit,
  recordFailedLogin,
} from '@/lib/auth/rate-limit';
import {
  SESSION_COOKIE_NAME,
  buildSessionCookieOptions,
  createSessionToken,
  sanitizeNextPath,
} from '@/lib/auth/session';
import { formatZodError, getClientIp, jsonError, safeLogError } from '@/lib/http';

const loginSchema = z.object({
  email: z.string().trim().email('Email không hợp lệ').transform((v) => v.toLowerCase()),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
  next: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError('Dữ liệu yêu cầu không hợp lệ.', 400);
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      const formatted = formatZodError(parsed.error);
      return jsonError(formatted.message, 400, { fieldErrors: formatted.fieldErrors });
    }

    const { email, password } = parsed.data;
    const rateKey = buildLoginRateLimitKey(getClientIp(request), email);
    const limit = checkLoginRateLimit(rateKey);
    if (!limit.allowed) {
      return jsonError(
        `Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau ${Math.ceil(limit.retryAfterSeconds / 60)} phút.`,
        429,
      );
    }

    const db = getDb();
    const [user] = await db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        role: users.role,
        isActive: users.isActive,
        passwordHash: users.passwordHash,
      })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!user || !verifyPassword(password, user.passwordHash)) {
      recordFailedLogin(rateKey);
      return jsonError('Email hoặc mật khẩu không đúng.', 401);
    }

    if (!user.isActive) {
      return jsonError('Tài khoản của bạn đã bị khóa. Vui lòng liên hệ quản trị viên.', 403);
    }

    clearLoginRateLimit(rateKey);
    const token = createSessionToken({
      userId: user.id,
      passwordHash: user.passwordHash,
    });

    const redirectTo = sanitizeNextPath(parsed.data.next);
    const response = NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      redirectTo,
    });

    response.cookies.set(SESSION_COOKIE_NAME, token, buildSessionCookieOptions());
    return response;
  } catch (error: unknown) {
    safeLogError('auth-login', error);
    return jsonError('Không thể đăng nhập lúc này. Vui lòng thử lại sau.', 500);
  }
}
