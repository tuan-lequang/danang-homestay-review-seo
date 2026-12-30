import { cache } from 'react';
import {
  getAllCategories,
  getAllTags,
  getDb,
  getPublishedPostBySlug,
  getPublishedPosts,
  getPublishedPostsForSitemap,
  getRelatedPosts,
  type PublishedPostDetail,
  type PublishedPostListItem,
  type RelatedPostSummary,
  type Tag,
} from '@danang/db';
import { RELATED_POSTS_DEFAULT_LIMIT } from '@danang/shared';
import {
  CATEGORY_SLUG_ORDER,
  DEFAULT_CATEGORIES,
  POSTS_PER_PAGE,
  type NavCategoryItem,
} from './site-config';

export interface PaginatedPostsResult {
  posts: PublishedPostListItem[];
  page: number;
  hasPrevPage: boolean;
  hasNextPage: boolean;
}

export const MAX_PAGINATION_PAGE = 1000;

export function hasDatabaseConfig(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(env.DATABASE_URL && env.DATABASE_URL.trim().length > 0);
}

export function parseSingleQueryParam(raw: string | string[] | undefined): string | undefined {
  if (Array.isArray(raw)) {
    return raw[0]?.trim() || undefined;
  }
  return raw?.trim() || undefined;
}

export function parsePageParam(raw: string | string[] | undefined): number {
  const value = parseSingleQueryParam(raw);
  if (!value || !/^\d+$/.test(value)) {
    return 1;
  }
  const parsed = Number.parseInt(value, 10);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    return 1;
  }
  return parsed;
}

export function sortCategoriesInEditorialOrder<T extends { slug: string; name: string }>(
  items: readonly T[],
): T[] {
  const orderMap = new Map<string, number>(
    CATEGORY_SLUG_ORDER.map((slug, index) => [slug, index]),
  );

  return [...items].sort((a, b) => {
    const rankA = orderMap.get(a.slug) ?? Number.MAX_SAFE_INTEGER;
    const rankB = orderMap.get(b.slug) ?? Number.MAX_SAFE_INTEGER;
    if (rankA !== rankB) {
      return rankA - rankB;
    }
    return a.name.localeCompare(b.name, 'vi');
  });
}

/**
 * Strictly fetches categories from PostgreSQL for page-level rendering
 * (errors propagate to Next.js error boundary instead of being hidden).
 */
export const getBlogCategories = cache(async (): Promise<NavCategoryItem[]> => {
  const rows = await getAllCategories(getDb());
  return sortCategoriesInEditorialOrder(
    rows.map((row) => ({
      slug: row.slug,
      name: row.name,
      description: row.description,
    })),
  );
});

/**
 * Fetches categories for the global header/footer layout with a safe fallback
 * so static routes (such as `/_not-found` during build without DATABASE_URL) never crash.
 * Shares the React.cache() entry of `getBlogCategories` to avoid duplicate DB queries.
 */
export const getNavCategories = cache(async (): Promise<NavCategoryItem[]> => {
  if (!hasDatabaseConfig()) {
    return [...DEFAULT_CATEGORIES];
  }

  try {
    const categories = await getBlogCategories();
    return categories.length > 0 ? categories : [...DEFAULT_CATEGORIES];
  } catch {
    return [...DEFAULT_CATEGORIES];
  }
});

export const getBlogTags = cache(async (): Promise<Tag[]> => {
  return getAllTags(getDb());
});

export async function getPaginatedPublishedPosts(options: {
  categorySlug?: string;
  tagSlug?: string;
  page?: number;
  pageSize?: number;
} = {}): Promise<PaginatedPostsResult> {
  const page = Math.max(1, Math.trunc(options.page ?? 1));
  const pageSize = Math.max(1, Math.trunc(options.pageSize ?? POSTS_PER_PAGE));

  if (page > MAX_PAGINATION_PAGE) {
    return {
      posts: [],
      page,
      hasPrevPage: true,
      hasNextPage: false,
    };
  }

  const offset = (page - 1) * pageSize;

  const rows = await getPublishedPosts(getDb(), {
    categorySlug: options.categorySlug,
    tagSlug: options.tagSlug,
    limit: pageSize + 1,
    offset,
  });

  const hasNextPage = rows.length > pageSize;
  const posts = hasNextPage ? rows.slice(0, pageSize) : rows;

  return {
    posts,
    page,
    hasPrevPage: page > 1,
    hasNextPage,
  };
}

export const getCachedPublishedPostBySlug = cache(
  async (slug: string): Promise<PublishedPostDetail | null> => {
    return getPublishedPostBySlug(getDb(), slug);
  },
);

export async function getPostRelatedItems(
  postId: string,
  limit = RELATED_POSTS_DEFAULT_LIMIT,
): Promise<RelatedPostSummary[]> {
  return getRelatedPosts(getDb(), postId, limit);
}

export async function getSitemapEntriesData(): Promise<{
  categories: NavCategoryItem[];
  posts: Array<{ slug: string; publishedAt: Date | null; updatedAt: Date }>;
}> {
  if (!hasDatabaseConfig()) {
    return {
      categories: [...DEFAULT_CATEGORIES],
      posts: [],
    };
  }

  const db = getDb();
  const [categoryRows, postRows] = await Promise.all([
    getAllCategories(db),
    getPublishedPostsForSitemap(db),
  ]);

  const categories =
    categoryRows.length > 0
      ? sortCategoriesInEditorialOrder(
          categoryRows.map((row) => ({
            slug: row.slug,
            name: row.name,
            description: row.description,
          })),
        )
      : [...DEFAULT_CATEGORIES];

  return {
    categories,
    posts: postRows,
  };
}
