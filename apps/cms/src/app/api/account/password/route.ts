import { NextResponse } from 'next/server';
import { requireApiSession } from '@/lib/auth/guards';
import {
  SESSION_COOKIE_NAME,
  buildSessionCookieOptions,
  createSessionToken,
} from '@/lib/auth/session';
import { jsonError, safeLogError } from '@/lib/http';
import { CmsServiceError } from '@/lib/services/posts';
import { changeOwnPassword } from '@/lib/services/users';

export async function POST(request: Request) {
  const auth = await requireApiSession('account:password');
  if (!auth.ok) {
    return auth.response;
  }

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError('Dữ liệu yêu cầu không hợp lệ.', 400);
    }

    const { newPasswordHash } = await changeOwnPassword(auth.user.id, body);
    const refreshedToken = createSessionToken({
      userId: auth.user.id,
      passwordHash: newPasswordHash,
    });

    const response = NextResponse.json({
      ok: true,
      message: 'Đổi mật khẩu thành công. Các phiên đăng nhập cũ trên thiết bị khác đã được đăng xuất.',
    });
    response.cookies.set(SESSION_COOKIE_NAME, refreshedToken, buildSessionCookieOptions());
    return response;
  } catch (error: unknown) {
    if (error instanceof CmsServiceError) {
      return jsonError(error.message, error.status, { fieldErrors: error.fieldErrors });
    }
    safeLogError('account-password', error);
    return jsonError('Không thể đổi mật khẩu lúc này.', 500);
  }
}
