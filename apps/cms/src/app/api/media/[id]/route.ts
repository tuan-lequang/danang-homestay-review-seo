import { requireApiSession } from '@/lib/auth/guards';
import { isUuid, jsonError, jsonOk, safeLogError } from '@/lib/http';
import { deleteCmsMedia, updateCmsMediaAlt } from '@/lib/services/media';
import { CmsServiceError } from '@/lib/services/posts';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireApiSession('media:upload');
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  if (!isUuid(id)) {
    return jsonError('ID ảnh không hợp lệ.', 400);
  }

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError('Dữ liệu yêu cầu không hợp lệ.', 400);
    }

    const mediaItem = await updateCmsMediaAlt(id, body);
    return jsonOk({ media: mediaItem });
  } catch (error: unknown) {
    if (error instanceof CmsServiceError) {
      return jsonError(error.message, error.status, { fieldErrors: error.fieldErrors });
    }
    safeLogError('media-update', error);
    return jsonError('Không thể cập nhật mô tả ảnh.', 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const auth = await requireApiSession('media:delete');
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = await context.params;
  if (!isUuid(id)) {
    return jsonError('ID ảnh không hợp lệ.', 400);
  }

  try {
    const result = await deleteCmsMedia(id);
    return jsonOk(result);
  } catch (error: unknown) {
    if (error instanceof CmsServiceError) {
      return jsonError(error.message, error.status);
    }
    safeLogError('media-delete', error);
    return jsonError('Không thể xóa ảnh lúc này.', 500);
  }
}
