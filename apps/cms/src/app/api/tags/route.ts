import { requireApiSession } from '@/lib/auth/guards';
import { jsonCreated, jsonError, jsonOk, safeLogError } from '@/lib/http';
import { CmsServiceError } from '@/lib/services/posts';
import { createTag, listTagsWithCounts } from '@/lib/services/taxonomies';

export async function GET() {
  const auth = await requireApiSession('tags:read');
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const tags = await listTagsWithCounts();
    return jsonOk({ tags });
  } catch (error: unknown) {
    safeLogError('tags-list', error);
    return jsonError('Không thể tải danh sách tags.', 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireApiSession('tags:create');
  if (!auth.ok) {
    return auth.response;
  }

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError('Dữ liệu tag không hợp lệ.', 400);
    }

    const rawObj =
      body && typeof body === 'object' && !Array.isArray(body)
        ? (body as Record<string, unknown>)
        : {};
    const quick = rawObj.quick === true;

    const result = await createTag(body, { returnExistingOnConflict: quick });
    return result.existed ? jsonOk(result) : jsonCreated(result);
  } catch (error: unknown) {
    if (error instanceof CmsServiceError) {
      return jsonError(error.message, error.status, { fieldErrors: error.fieldErrors });
    }
    safeLogError('tags-create', error);
    return jsonError('Không thể tạo tag mới.', 500);
  }
}
