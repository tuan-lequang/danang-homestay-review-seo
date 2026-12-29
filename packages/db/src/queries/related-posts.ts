import { RELATED_POSTS_DEFAULT_LIMIT } from '@danang/shared';
import { and, desc, eq, inArray, ne, sql } from 'drizzle-orm';
import type { Database } from '../client.js';
import { categories } from '../schema/categories.js';
import { postTags } from '../schema/post-tags.js';
import { posts } from '../schema/posts.js';

export interface RelatedPostSummary {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  publishedAt: Date | null;
  categoryId: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  sharedTagCount: number;
}

/**
 * Fetch up to `limit` (default 3) PUBLISHED related posts for a given postId.
 * Mirrors `@danang/shared`'s `selectRelatedPosts` ranking:
 * same category (+2) and shared tags (+1 each), backfilled by newest PUBLISHED posts.
 */
export async function getRelatedPosts(
  db: Database,
  postId: string,
  limit = RELATED_POSTS_DEFAULT_LIMIT,
): Promise<RelatedPostSummary[]> {
  if (limit <= 0) {
    return [];
  }

  const [currentPost] = await db
    .select({
      id: posts.id,
      categoryId: posts.categoryId,
    })
    .from(posts)
    .where(eq(posts.id, postId))
    .limit(1);

  if (!currentPost) {
    return [];
  }

  const currentTagRows = await db
    .select({ tagId: postTags.tagId })
    .from(postTags)
    .where(eq(postTags.postId, postId));

  const currentTagIds = currentTagRows.map((row) => row.tagId);

  const sameCategoryExpr = currentPost.categoryId
    ? sql<number>`CASE WHEN ${posts.categoryId} = ${currentPost.categoryId} THEN 1 ELSE 0 END`
    : sql<number>`0`;

  const sharedTagCountExpr =
    currentTagIds.length > 0
      ? sql<number>`COUNT(DISTINCT CASE WHEN ${inArray(postTags.tagId, currentTagIds)} THEN ${postTags.tagId} END)::int`
      : sql<number>`0`;

  const scoreExpr = sql<number>`(${sameCategoryExpr} * 2) + (${sharedTagCountExpr})`;
  const isRelatedExpr = sql<number>`CASE WHEN (${sameCategoryExpr}) > 0 OR (${sharedTagCountExpr}) > 0 THEN 1 ELSE 0 END`;

  return db
    .select({
      id: posts.id,
      title: posts.title,
      slug: posts.slug,
      excerpt: posts.excerpt,
      coverImageUrl: posts.coverImageUrl,
      coverImageAlt: posts.coverImageAlt,
      publishedAt: posts.publishedAt,
      categoryId: posts.categoryId,
      categoryName: categories.name,
      categorySlug: categories.slug,
      sharedTagCount: sharedTagCountExpr,
    })
    .from(posts)
    .leftJoin(categories, eq(posts.categoryId, categories.id))
    .leftJoin(postTags, eq(postTags.postId, posts.id))
    .where(and(eq(posts.status, 'PUBLISHED'), ne(posts.id, postId)))
    .groupBy(posts.id, categories.id)
    .orderBy(
      desc(isRelatedExpr),
      desc(scoreExpr),
      desc(sameCategoryExpr),
      desc(sharedTagCountExpr),
      sql`${posts.publishedAt} DESC NULLS LAST`,
      posts.id,
    )
    .limit(limit);
}
