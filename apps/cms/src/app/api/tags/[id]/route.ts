import { requireApiSession } from '@/lib/auth/guards';
import { isUuid, jsonError, jsonOk, safeLogError } from '@/lib/http';
import { CmsServiceError } from '@/lib/services/posts';
import { deleteTag, updateTag } from '@/lib/services/taxonomies';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireApiSession('tags:manage');
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  if (!isUuid(id)) {
    return jsonError('ID tag không hợp lệ.', 400);
  }

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError('Dữ liệu tag không hợp lệ.', 400);
    }

    const tag = await updateTag(id, body);
    return jsonOk({ tag });
  } catch (error: unknown) {
    if (error instanceof CmsServiceError) {
      return jsonError(error.message, error.status, { fieldErrors: error.fieldErrors });
    }
    safeLogError('tags-update', error);
    return jsonError('Không thể cập nhật tag.', 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireApiSession('tags:manage');
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  if (!isUuid(id)) {
    return jsonError('ID tag không hợp lệ.', 400);
  }

  try {
    await deleteTag(id);
    return jsonOk({ deletedId: id });
  } catch (error: unknown) {
    if (error instanceof CmsServiceError) {
      return jsonError(error.message, error.status);
    }
    safeLogError('tags-delete', error);
    return jsonError('Không thể xóa tag.', 500);
  }
}
