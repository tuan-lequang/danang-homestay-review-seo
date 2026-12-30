import { buildCanonicalPostUrl } from '@danang/shared';
import type { MetadataRoute } from 'next';
import { getSitemapEntriesData } from '@/lib/blog-data';
import { buildCanonicalCategoryUrl, getSiteUrl } from '@/lib/site-config';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const { categories, posts } = await getSitemapEntriesData();

  const latestPostTimestamp = posts.reduce<Date | null>((latest, item) => {
    const candidate = item.updatedAt ?? item.publishedAt;
    if (!candidate) {
      return latest;
    }
    if (!latest || candidate.getTime() > latest.getTime()) {
      return candidate;
    }
    return latest;
  }, null);

  const fallbackDate = latestPostTimestamp ?? new Date();

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/`,
      lastModified: fallbackDate,
      changeFrequency: 'daily',
      priority: 1,
    },
    ...categories.map((category) => ({
      url: buildCanonicalCategoryUrl(siteUrl, category.slug),
      lastModified: fallbackDate,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
  ];

  const postEntries: MetadataRoute.Sitemap = posts.map((post) => ({
    url: buildCanonicalPostUrl(siteUrl, post.slug),
    lastModified: post.updatedAt ?? post.publishedAt ?? fallbackDate,
    changeFrequency: 'weekly',
    priority: 0.9,
  }));

  return [...staticEntries, ...postEntries];
}
