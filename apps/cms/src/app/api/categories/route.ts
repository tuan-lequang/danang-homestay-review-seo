import { requireApiSession } from '@/lib/auth/guards';
import { jsonCreated, jsonError, jsonOk, safeLogError } from '@/lib/http';
import { CmsServiceError } from '@/lib/services/posts';
import { createCategory, listCategoriesWithCounts } from '@/lib/services/taxonomies';

export async function GET() {
  const auth = await requireApiSession('categories:read');
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const categories = await listCategoriesWithCounts();
    return jsonOk({ categories });
  } catch (error: unknown) {
    safeLogError('categories-list', error);
    return jsonError('Không thể tải danh sách danh mục.', 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireApiSession('categories:manage');
  if (!auth.ok) {
    return auth.response;
  }

  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError('Dữ liệu danh mục không hợp lệ.', 400);
    }

    const category = await createCategory(body);
    return jsonCreated({ category });
  } catch (error: unknown) {
    if (error instanceof CmsServiceError) {
      return jsonError(error.message, error.status, { fieldErrors: error.fieldErrors });
    }
    safeLogError('categories-create', error);
    return jsonError('Không thể tạo danh mục mới.', 500);
  }
}
