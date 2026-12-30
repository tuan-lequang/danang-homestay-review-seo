import type { Metadata } from 'next';
import { PostForm } from '@/components/posts/PostForm';
import { requirePageSession } from '@/lib/auth/guards';
import { getBlogUrl } from '@/lib/env';
import { listCategoriesWithCounts, listTagsWithCounts } from '@/lib/services/taxonomies';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Viết bài mới',
};

export default async function NewPostPage() {
  const user = await requirePageSession('/posts/new');
  const [categories, tags] = await Promise.all([
    listCategoriesWithCounts(),
    listTagsWithCounts(),
  ]);

  return (
    <PostForm
      mode="create"
      categories={categories}
      initialTags={tags}
      blogUrl={getBlogUrl()}
      userRole={user.role}
    />
  );
}
