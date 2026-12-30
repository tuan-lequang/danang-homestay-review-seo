import { requireApiSession } from '@/lib/auth/guards';
import { jsonError, jsonOk, safeLogError } from '@/lib/http';
import { listCmsMedia } from '@/lib/services/media';

export async function GET(request: Request) {
  const auth = await requireApiSession('media:read');
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get('q') ?? undefined;
    const page = Number(searchParams.get('page') ?? '1') || 1;
    const pageSize = Number(searchParams.get('pageSize') ?? '24') || 24;

    const result = await listCmsMedia({ q, page, pageSize });
    return jsonOk(result);
  } catch (error: unknown) {
    safeLogError('media-list', error);
    return jsonError('Không thể tải thư viện ảnh.', 500);
  }
}
