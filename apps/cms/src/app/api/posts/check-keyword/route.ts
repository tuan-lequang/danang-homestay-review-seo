import { requireApiSession } from '@/lib/auth/guards';
import { isUuid, jsonError, jsonOk, safeLogError } from '@/lib/http';
import { countPostsForKeywordCheck } from '@/lib/services/posts';

export async function GET(request: Request) {
  const auth = await requireApiSession('posts:read');
  if (!auth.ok) {
    return auth.response;
  }

  try {
    const { searchParams } = new URL(request.url);
    const keyword = searchParams.get('keyword')?.trim() ?? '';
    const rawExcludeId = searchParams.get('excludePostId')?.trim();
    const excludePostId = rawExcludeId && isUuid(rawExcludeId) ? rawExcludeId : undefined;

    if (!keyword) {
      return jsonOk({ conflicts: [] });
    }

    const conflicts = await countPostsForKeywordCheck(keyword, excludePostId);
    return jsonOk({ conflicts });
  } catch (error: unknown) {
    safeLogError('posts-check-keyword', error);
    return jsonError('Không thể kiểm tra trùng từ khóa lúc này.', 500);
  }
}
