import { NextResponse } from 'next/server';
import { requireApiAdmin } from '@/lib/auth/guards';
import {
  SESSION_COOKIE_NAME,
  buildSessionCookieOptions,
  createSessionToken,
} from '@/lib/auth/session';
import { isUuid, jsonError, safeLogError } from '@/lib/http';
import { CmsServiceError } from '@/lib/services/posts';
import { updateCmsUser } from '@/lib/services/users';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireApiAdmin();
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  if (!isUuid(id)) {
    return jsonError('ID người dùng không hợp lệ.', 400);
  }

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError('Dữ liệu cập nhật người dùng không hợp lệ.', 400);
    }

    const result = await updateCmsUser(id, body, auth.user);
    const response = NextResponse.json({
      user: result.user,
      passwordChanged: result.passwordChanged,
    });

    // Keep current admin logged in if they reset their own password.
    if (id === auth.user.id && result.newPasswordHash) {
      const refreshedToken = createSessionToken({
        userId: auth.user.id,
        passwordHash: result.newPasswordHash,
      });
      response.cookies.set(SESSION_COOKIE_NAME, refreshedToken, buildSessionCookieOptions());
    }

    return response;
  } catch (error: unknown) {
    if (error instanceof CmsServiceError) {
      return jsonError(error.message, error.status, { fieldErrors: error.fieldErrors });
    }
    safeLogError('users-update', error);
    return jsonError('Không thể cập nhật người dùng.', 500);
  }
}
