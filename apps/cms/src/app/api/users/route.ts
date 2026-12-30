import { requireApiAdmin } from '@/lib/auth/guards';
import { jsonCreated, jsonError, jsonOk, safeLogError } from '@/lib/http';
import { CmsServiceError } from '@/lib/services/posts';
import { createCmsUser, listUsersWithStats } from '@/lib/services/users';

export async function GET() {
  const auth = await requireApiAdmin();
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const users = await listUsersWithStats();
    return jsonOk({ users });
  } catch (error: unknown) {
    safeLogError('users-list', error);
    return jsonError('Không thể tải danh sách người dùng.', 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireApiAdmin();
  if (!auth.ok) {
    return auth.response;
  }

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError('Dữ liệu người dùng không hợp lệ.', 400);
    }

    const user = await createCmsUser(body);
    return jsonCreated({ user });
  } catch (error: unknown) {
    if (error instanceof CmsServiceError) {
      return jsonError(error.message, error.status, { fieldErrors: error.fieldErrors });
    }
    safeLogError('users-create', error);
    return jsonError('Không thể tạo tài khoản người dùng.', 500);
  }
}
