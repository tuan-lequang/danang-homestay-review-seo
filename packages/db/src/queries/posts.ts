import { buildPostPath, isValidSlug, normalizeTargetKeyword } from '@danang/shared';
import { and, desc, eq, inArray, ne, sql } from 'drizzle-orm';
import type { Database } from '../client.js';
import { categories } from '../schema/categories.js';
import { postTags } from '../schema/post-tags.js';
import { posts, type Post } from '../schema/posts.js';
import { redirects } from '../schema/redirects.js';
import { tags } from '../schema/tags.js';
import { users } from '../schema/users.js';

export interface PublishedPostListItem {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  publishedAt: Date | null;
  updatedAt: Date;
  category: {
    id: string;
    name: string;
    slug: string;
  } | null;
  author: {
    id: string;
    name: string;
  };
}

export interface PublishedPostDetail extends PublishedPostListItem {
  content: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  targetKeyword: string | null;
  canonicalUrl: string | null;
  tags: Array<{
    id: string;
    name: string;
    slug: string;
  }>;
}

export async function getPublishedPosts(
  db: Database,
  options: {
    categorySlug?: string;
    tagSlug?: string;
    limit?: number;
    offset?: number;
  } = {},
): Promise<PublishedPostListItem[]> {
  const { categorySlug, tagSlug, limit = 12, offset = 0 } = options;
  const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
  const safeOffset = Math.max(0, Math.trunc(offset));

  const conditions = [eq(posts.status, 'PUBLISHED')];

  if (categorySlug) {
    conditions.push(eq(categories.slug, categorySlug));
  }

  if (tagSlug) {
    const taggedRows = await db
      .select({ postId: postTags.postId })
      .from(postTags)
      .innerJoin(tags, eq(postTags.tagId, tags.id))
      .where(eq(tags.slug, tagSlug));

    const postIds = taggedRows.map((row) => row.postId);
    if (postIds.length === 0) {
      return [];
    }
    conditions.push(inArray(posts.id, postIds));
  }

  const rows = await db
    .select({
      id: posts.id,
      title: posts.title,
      slug: posts.slug,
      excerpt: posts.excerpt,
      coverImageUrl: posts.coverImageUrl,
      coverImageAlt: posts.coverImageAlt,
      publishedAt: posts.publishedAt,
      updatedAt: posts.updatedAt,
      categoryId: categories.id,
      categoryName: categories.name,
      categorySlug: categories.slug,
      authorId: users.id,
      authorName: users.name,
    })
    .from(posts)
    .innerJoin(users, eq(posts.authorId, users.id))
    .leftJoin(categories, eq(posts.categoryId, categories.id))
    .where(and(...conditions))
    .orderBy(sql`${posts.publishedAt} DESC NULLS LAST`, desc(posts.createdAt))
    .limit(safeLimit)
    .offset(safeOffset);

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt,
    coverImageUrl: row.coverImageUrl,
    coverImageAlt: row.coverImageAlt,
    publishedAt: row.publishedAt,
    updatedAt: row.updatedAt,
    category:
      row.categoryId && row.categoryName && row.categorySlug
        ? { id: row.categoryId, name: row.categoryName, slug: row.categorySlug }
        : null,
    author: {
      id: row.authorId,
      name: row.authorName,
    },
  }));
}

export async function getPublishedPostBySlug(
  db: Database,
  slug: string,
): Promise<PublishedPostDetail | null> {
  const [row] = await db
    .select({
      id: posts.id,
      title: posts.title,
      slug: posts.slug,
      excerpt: posts.excerpt,
      content: posts.content,
      coverImageUrl: posts.coverImageUrl,
      coverImageAlt: posts.coverImageAlt,
      metaTitle: posts.metaTitle,
      metaDescription: posts.metaDescription,
      targetKeyword: posts.targetKeyword,
      canonicalUrl: posts.canonicalUrl,
      publishedAt: posts.publishedAt,
      updatedAt: posts.updatedAt,
      categoryId: categories.id,
      categoryName: categories.name,
      categorySlug: categories.slug,
      authorId: users.id,
      authorName: users.name,
    })
    .from(posts)
    .innerJoin(users, eq(posts.authorId, users.id))
    .leftJoin(categories, eq(posts.categoryId, categories.id))
    .where(and(eq(posts.slug, slug), eq(posts.status, 'PUBLISHED')))
    .limit(1);

  if (!row) {
    return null;
  }

  const tagRows = await db
    .select({
      id: tags.id,
      name: tags.name,
      slug: tags.slug,
    })
    .from(postTags)
    .innerJoin(tags, eq(postTags.tagId, tags.id))
    .where(eq(postTags.postId, row.id))
    .orderBy(tags.name);

  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt,
    content: row.content,
    coverImageUrl: row.coverImageUrl,
    coverImageAlt: row.coverImageAlt,
    metaTitle: row.metaTitle,
    metaDescription: row.metaDescription,
    targetKeyword: row.targetKeyword,
    canonicalUrl: row.canonicalUrl,
    publishedAt: row.publishedAt,
    updatedAt: row.updatedAt,
    category:
      row.categoryId && row.categoryName && row.categorySlug
        ? { id: row.categoryId, name: row.categoryName, slug: row.categorySlug }
        : null,
    author: {
      id: row.authorId,
      name: row.authorName,
    },
    tags: tagRows,
  };
}

export async function getPublishedPostsForSitemap(db: Database): Promise<
  Array<{
    slug: string;
    publishedAt: Date | null;
    updatedAt: Date;
  }>
> {
  return db
    .select({
      slug: posts.slug,
      publishedAt: posts.publishedAt,
      updatedAt: posts.updatedAt,
    })
    .from(posts)
    .where(eq(posts.status, 'PUBLISHED'))
    .orderBy(sql`${posts.publishedAt} DESC NULLS LAST`);
}

export interface DuplicateKeywordConflict {
  id: string;
  title: string;
  slug: string;
  targetKeyword: string | null;
}

/**
 * Soft cannibalization check: finds any other PUBLISHED post using the same normalized target keyword.
 */
export async function findDuplicateTargetKeyword(
  db: Database,
  targetKeyword: string,
  excludePostId?: string,
): Promise<DuplicateKeywordConflict[]> {
  const normalized = normalizeTargetKeyword(targetKeyword);
  if (!normalized) {
    return [];
  }

  const normalizedColumnExpr = sql`LOWER(TRIM(REGEXP_REPLACE(${posts.targetKeyword}, '\\s+', ' ', 'g')))`;
  const conditions = [
    eq(posts.status, 'PUBLISHED'),
    sql`${normalizedColumnExpr} = ${normalized}`,
  ];

  if (excludePostId) {
    conditions.push(ne(posts.id, excludePostId));
  }

  return db
    .select({
      id: posts.id,
      title: posts.title,
      slug: posts.slug,
      targetKeyword: posts.targetKeyword,
    })
    .from(posts)
    .where(and(...conditions));
}

export interface UpdatePostSlugResult {
  post: Post;
  oldSlug: string;
  newSlug: string;
  redirectCreated: boolean;
}

/**
 * Updates a post's slug inside a single DB transaction.
 * If the post is PUBLISHED or was previously published (`publishedAt !== null`),
 * creates a 301 redirect from `/bai-viet/{oldSlug}` to `/bai-viet/{newSlug}`
 * and collapses any existing redirect chains pointing to the old path.
 */
export async function updatePostSlugWithRedirect(
  db: Database,
  params: {
    postId: string;
    newSlug: string;
  },
): Promise<UpdatePostSlugResult | null> {
  const normalizedNewSlug = params.newSlug.trim();
  if (!isValidSlug(normalizedNewSlug)) {
    throw new Error(`Invalid slug format: "${params.newSlug}"`);
  }

  return db.transaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(posts)
      .where(eq(posts.id, params.postId))
      .limit(1);

    if (!existing) {
      return null;
    }

    const oldSlug = existing.slug;
    const newSlug = normalizedNewSlug;

    if (oldSlug === newSlug) {
      return {
        post: existing,
        oldSlug,
        newSlug,
        redirectCreated: false,
      };
    }

    const [updated] = await tx
      .update(posts)
      .set({
        slug: newSlug,
        updatedAt: new Date(),
      })
      .where(eq(posts.id, params.postId))
      .returning();

    if (!updated) {
      return null;
    }

    const wasEverPublished = existing.status === 'PUBLISHED' || existing.publishedAt !== null;
    let redirectCreated = false;

    if (wasEverPublished) {
      const fromPath = buildPostPath(oldSlug);
      const toPath = buildPostPath(newSlug);

      // Remove reverse redirect if slug was renamed back to a previously redirected path.
      await tx.delete(redirects).where(eq(redirects.fromPath, toPath));

      // Collapse chains: existing redirects pointing to old path now point directly to new path.
      await tx
        .update(redirects)
        .set({ toPath })
        .where(eq(redirects.toPath, fromPath));

      await tx
        .insert(redirects)
        .values({
          fromPath,
          toPath,
          statusCode: 301,
          postId: existing.id,
        })
        .onConflictDoUpdate({
          target: redirects.fromPath,
          set: {
            toPath,
            statusCode: 301,
            postId: existing.id,
          },
        });

      redirectCreated = true;
    }

    return {
      post: updated,
      oldSlug,
      newSlug,
      redirectCreated,
    };
  });
}
