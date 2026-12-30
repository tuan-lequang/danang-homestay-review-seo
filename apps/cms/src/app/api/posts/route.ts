import { requireApiSession } from '@/lib/auth/guards';
import { isUuid, jsonCreated, jsonError, jsonOk, safeLogError } from '@/lib/http';
import { CmsServiceError, createCmsPost, listCmsPosts } from '@/lib/services/posts';

export async function GET(request: Request) {
  const auth = await requireApiSession('posts:read');
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') ?? undefined;
    const status = searchParams.get('status') ?? undefined;
    const rawCategoryId = searchParams.get('categoryId')?.trim();
    const categoryId = rawCategoryId && isUuid(rawCategoryId) ? rawCategoryId : undefined;
    const page = Number(searchParams.get('page') ?? '1') || 1;
    const pageSize = Number(searchParams.get('pageSize') ?? '20') || 20;

    const result = await listCmsPosts({ q, status, categoryId, page, pageSize });
    return jsonOk(result);
  } catch (error: unknown) {
    safeLogError('posts-list', error);
    return jsonError('Không thể tải danh sách bài viết.', 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireApiSession('posts:write');
  if (!auth.ok) {
    return auth.response;
  }

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError('Dữ liệu bài viết không hợp lệ.', 400);
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return jsonError('Dữ liệu bài viết phải là đối tượng JSON.', 400);
    }

    const result = await createCmsPost(body as Record<string, unknown>, auth.user);
    return jsonCreated(result);
  } catch (error: unknown) {
    if (error instanceof CmsServiceError) {
      return jsonError(error.message, error.status, { fieldErrors: error.fieldErrors });
    }
    safeLogError('posts-create', error);
    return jsonError('Không thể lưu bài viết lúc này.', 500);
  }
}
