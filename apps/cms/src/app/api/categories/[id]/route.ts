import { requireApiSession } from '@/lib/auth/guards';
import { isUuid, jsonError, jsonOk, safeLogError } from '@/lib/http';
import { CmsServiceError } from '@/lib/services/posts';
import { deleteCategory, updateCategory } from '@/lib/services/taxonomies';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireApiSession('categories:manage');
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  if (!isUuid(id)) {
    return jsonError('ID danh mục không hợp lệ.', 400);
  }

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError('Dữ liệu danh mục không hợp lệ.', 400);
    }

    const category = await updateCategory(id, body);
    return jsonOk({ category });
  } catch (error: unknown) {
    if (error instanceof CmsServiceError) {
      return jsonError(error.message, error.status, { fieldErrors: error.fieldErrors });
    }
    safeLogError('categories-update', error);
    return jsonError('Không thể cập nhật danh mục.', 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireApiSession('categories:manage');
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  if (!isUuid(id)) {
    return jsonError('ID danh mục không hợp lệ.', 400);
  }

  try {
    await deleteCategory(id);
    return jsonOk({ deletedId: id });
  } catch (error: unknown) {
    if (error instanceof CmsServiceError) {
      return jsonError(error.message, error.status);
    }
    safeLogError('categories-delete', error);
    return jsonError('Không thể xóa danh mục.', 500);
  }
}
