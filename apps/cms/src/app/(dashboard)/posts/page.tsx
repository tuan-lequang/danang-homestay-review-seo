import type { Metadata } from 'next';
import { PostsTableClient } from '@/components/posts/PostsTableClient';
import { requirePageSession } from '@/lib/auth/guards';
import { getBlogUrl } from '@/lib/env';
import { listCmsPosts } from '@/lib/services/posts';
import { listCategoriesWithCounts } from '@/lib/services/taxonomies';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Quản lý bài viết',
};

export default async function PostsPage() {
  const user = await requirePageSession('/posts');
  const [initialData, categories] = await Promise.all([
    listCmsPosts({ page: 1, pageSize: 20 }),
    listCategoriesWithCounts(),
  ]);

  return (
    <PostsTableClient
      initialData={initialData}
      categories={categories}
      blogUrl={getBlogUrl()}
      userRole={user.role}
    />
  );
}
