import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PostForm } from '@/components/posts/PostForm';
import { requirePageSession } from '@/lib/auth/guards';
import { getBlogUrl } from '@/lib/env';
import { isUuid } from '@/lib/http';
import { getCmsPostById } from '@/lib/services/posts';
import { listCategoriesWithCounts, listTagsWithCounts } from '@/lib/services/taxonomies';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Chỉnh sửa bài viết',
};

export default async function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await requirePageSession(`/posts/${id}`);

  if (!isUuid(id)) {
    notFound();
  }

  const [post, categories, tags] = await Promise.all([
    getCmsPostById(id),
    listCategoriesWithCounts(),
    listTagsWithCounts(),
  ]);

  if (!post) {
    notFound();
  }

  return (
    <PostForm
      mode="edit"
      initialPost={post}
      categories={categories}
      initialTags={tags}
      blogUrl={getBlogUrl()}
      userRole={user.role}
    />
  );
}
