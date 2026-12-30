import type { Metadata } from 'next';
import { TaxonomiesClient } from '@/components/taxonomies/TaxonomiesClient';
import { requirePageSession } from '@/lib/auth/guards';
import { listCategoriesWithCounts, listTagsWithCounts } from '@/lib/services/taxonomies';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Danh mục & Tags',
};

export default async function TaxonomiesPage() {
  const user = await requirePageSession('/taxonomies');
  const [categories, tags] = await Promise.all([
    listCategoriesWithCounts(),
    listTagsWithCounts(),
  ]);

  return (
    <TaxonomiesClient
      initialCategories={categories}
      initialTags={tags}
      userRole={user.role}
    />
  );
}
