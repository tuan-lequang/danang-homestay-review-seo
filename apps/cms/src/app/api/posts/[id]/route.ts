import { requireApiSession } from '@/lib/auth/guards';
import { isUuid, jsonError, jsonOk, safeLogError } from '@/lib/http';
import {
  CmsServiceError,
  deleteCmsPost,
  getCmsPostById,
  updateCmsPost,
} from '@/lib/services/posts';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  const auth = await requireApiSession('posts:read');
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  if (!isUuid(id)) {
    return jsonError('ID bài viết không hợp lệ.', 400);
  }

  try {
    const post = await getCmsPostById(id);
    if (!post) {
      return jsonError('Không tìm thấy bài viết.', 404);
    }
    return jsonOk({ post });
  } catch (error: unknown) {
    safeLogError('posts-get', error);
    return jsonError('Không thể tải chi tiết bài viết.', 500);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireApiSession('posts:write');
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  if (!isUuid(id)) {
    return jsonError('ID bài viết không hợp lệ.', 400);
  }

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError('Dữ liệu cập nhật bài viết không hợp lệ.', 400);
    }

    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return jsonError('Dữ liệu cập nhật phải là đối tượng JSON.', 400);
    }

    const result = await updateCmsPost(id, body as Record<string, unknown>);
    return jsonOk(result);
  } catch (error: unknown) {
    if (error instanceof CmsServiceError) {
      return jsonError(error.message, error.status, { fieldErrors: error.fieldErrors });
    }
    safeLogError('posts-update', error);
    return jsonError('Không thể cập nhật bài viết lúc này.', 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireApiSession('posts:delete');
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  if (!isUuid(id)) {
    return jsonError('ID bài viết không hợp lệ.', 400);
  }

  try {
    const result = await deleteCmsPost(id);
    return jsonOk(result);
  } catch (error: unknown) {
    if (error instanceof CmsServiceError) {
      return jsonError(error.message, error.status);
    }
    safeLogError('posts-delete', error);
    return jsonError('Không thể xóa bài viết lúc này.', 500);
  }
}
