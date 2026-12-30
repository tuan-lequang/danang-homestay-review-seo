import { requireApiSession } from '@/lib/auth/guards';
import { isUuid, jsonError, jsonOk, safeLogError } from '@/lib/http';
import { triggerBlogRevalidate } from '@/lib/revalidate';
import { getCmsPostById } from '@/lib/services/posts';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(_request: Request, context: RouteContext) {
  const auth = await requireApiSession('posts:write');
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

    const revalidation = await triggerBlogRevalidate({
      slug: post.slug,
      ...(post.category?.slug ? { categorySlug: post.category.slug } : {}),
    });

    return jsonOk({ revalidation });
  } catch (error: unknown) {
    safeLogError('posts-revalidate', error);
    return jsonError('Không thể gửi yêu cầu đồng bộ sang Blog.', 500);
  }
}
