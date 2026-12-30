import { randomBytes } from 'node:crypto';
import {
  categories,
  findDuplicateTargetKeyword,
  getDb,
  postTags,
  posts,
  tags,
  updatePostSlugWithRedirect,
  users,
  type Database,
  type DuplicateKeywordConflict,
  type Post,
} from '@danang/db';
import {
  POST_STATUSES,
  getPostSchemaForStatus,
  slugifyVietnamese,
  type PostStatus,
} from '@danang/shared';
import { and, count, desc, eq, ilike, inArray, ne, or, sql } from 'drizzle-orm';
import type { SessionUser } from '../auth/guards';
import { formatZodError, isPgUniqueViolation, type FieldErrors } from '../http';
import {
  revalidatePostChange,
  type RevalidatePostChangeParams,
  type RevalidationResult,
} from '../revalidate';

export class CmsServiceError extends Error {
  readonly status: number;
  readonly fieldErrors?: FieldErrors;

  constructor(message: string, status = 400, fieldErrors?: FieldErrors) {
    super(message);
    this.name = 'CmsServiceError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

export interface CmsPostListItem {
  id: string;
  title: string;
  slug: string;
  status: PostStatus;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  targetKeyword: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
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

export interface CmsPostListResult {
  items: CmsPostListItem[];
  total: number;
  page: number;
  pageSize: number;
  counts: {
    all: number;
    published: number;
    draft: number;
    archived: number;
  };
}

export interface CmsPostDetail {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string | null;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  status: PostStatus;
  categoryId: string | null;
  tagIds: string[];
  metaTitle: string | null;
  metaDescription: string | null;
  targetKeyword: string | null;
  canonicalUrl: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  author: {
    id: string;
    name: string;
  };
  category: {
    id: string;
    name: string;
    slug: string;
  } | null;
}

export interface PostMutationDeps {
  db?: Database;
  revalidate?: (params: RevalidatePostChangeParams) => Promise<RevalidationResult>;
  updateSlugWithRedirect?: typeof updatePostSlugWithRedirect;
  findDuplicateKeyword?: typeof findDuplicateTargetKeyword;
}

function isPostStatus(value: unknown): value is PostStatus {
  return typeof value === 'string' && (POST_STATUSES as readonly string[]).includes(value);
}

function serializeDate(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null;
}

async function resolveCategorySlug(db: Database, categoryId: string | null): Promise<string | null> {
  if (!categoryId) {
    return null;
  }
  const [cat] = await db
    .select({ slug: categories.slug })
    .from(categories)
    .where(eq(categories.id, categoryId))
    .limit(1);
  return cat?.slug ?? null;
}

async function ensureCategoryAndTagsExist(
  db: Database,
  categoryId: string | null | undefined,
  tagIds: string[],
): Promise<string | null> {
  let categorySlug: string | null = null;
  if (categoryId) {
    const [cat] = await db
      .select({ id: categories.id, slug: categories.slug })
      .from(categories)
      .where(eq(categories.id, categoryId))
      .limit(1);
    if (!cat) {
      throw new CmsServiceError('Danh mục đã chọn không tồn tại.', 400, {
        categoryId: 'Danh mục không tồn tại.',
      });
    }
    categorySlug = cat.slug;
  }

  if (tagIds.length > 0) {
    const foundTags = await db
      .select({ id: tags.id })
      .from(tags)
      .where(inArray(tags.id, tagIds));
    if (foundTags.length !== tagIds.length) {
      throw new CmsServiceError('Một hoặc nhiều thẻ (tags) đã chọn không tồn tại.', 400, {
        tagIds: 'Danh sách thẻ không hợp lệ.',
      });
    }
  }

  return categorySlug;
}

async function generateUniqueDraftSlug(db: Database, title: string): Promise<string> {
  const baseSlug =
    slugifyVietnamese(title).slice(0, 220) ||
    `bai-viet-nhap-${randomBytes(3).toString('hex')}`;

  let candidate = baseSlug;
  for (let suffix = 2; suffix <= 25; suffix += 1) {
    const [existing] = await db
      .select({ id: posts.id })
      .from(posts)
      .where(eq(posts.slug, candidate))
      .limit(1);
    if (!existing) {
      return candidate;
    }
    candidate = `${baseSlug}-${suffix}`;
  }

  return `${baseSlug}-${randomBytes(3).toString('hex')}`;
}

export async function listCmsPosts(
  filters: {
    q?: string;
    status?: string;
    categoryId?: string;
    page?: number;
    pageSize?: number;
  } = {},
  db: Database = getDb(),
): Promise<CmsPostListResult> {
  const page = Math.max(1, Math.trunc(filters.page ?? 1));
  const pageSize = Math.min(50, Math.max(1, Math.trunc(filters.pageSize ?? 20)));
  const offset = (page - 1) * pageSize;

  const conditions = [];
  const search = filters.q?.trim();
  if (search) {
    const pattern = `%${search}%`;
    conditions.push(
      or(
        ilike(posts.title, pattern),
        ilike(posts.slug, pattern),
        ilike(posts.targetKeyword, pattern),
      ),
    );
  }

  if (filters.status && isPostStatus(filters.status)) {
    conditions.push(eq(posts.status, filters.status));
  }

  if (filters.categoryId && filters.categoryId.trim().length > 0) {
    conditions.push(eq(posts.categoryId, filters.categoryId.trim()));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [rows, totalRows, statusCounts] = await Promise.all([
    db
      .select({
        id: posts.id,
        title: posts.title,
        slug: posts.slug,
        status: posts.status,
        coverImageUrl: posts.coverImageUrl,
        coverImageAlt: posts.coverImageAlt,
        targetKeyword: posts.targetKeyword,
        publishedAt: posts.publishedAt,
        createdAt: posts.createdAt,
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
      .where(whereClause)
      .orderBy(desc(posts.updatedAt), desc(posts.createdAt))
      .limit(pageSize)
      .offset(offset),
    db.select({ total: count() }).from(posts).where(whereClause),
    db
      .select({
        status: posts.status,
        total: count(),
      })
      .from(posts)
      .groupBy(posts.status),
  ]);

  const counts = { all: 0, published: 0, draft: 0, archived: 0 };
  for (const entry of statusCounts) {
    const n = Number(entry.total ?? 0);
    counts.all += n;
    if (entry.status === 'PUBLISHED') counts.published = n;
    if (entry.status === 'DRAFT') counts.draft = n;
    if (entry.status === 'ARCHIVED') counts.archived = n;
  }

  return {
    items: rows.map((row) => ({
      id: row.id,
      title: row.title,
      slug: row.slug,
      status: row.status,
      coverImageUrl: row.coverImageUrl,
      coverImageAlt: row.coverImageAlt,
      targetKeyword: row.targetKeyword,
      publishedAt: serializeDate(row.publishedAt),
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
      category:
        row.categoryId && row.categoryName && row.categorySlug
          ? { id: row.categoryId, name: row.categoryName, slug: row.categorySlug }
          : null,
      author: {
        id: row.authorId,
        name: row.authorName,
      },
    })),
    total: Number(totalRows[0]?.total ?? 0),
    page,
    pageSize,
    counts,
  };
}

export async function getCmsPostById(
  postId: string,
  db: Database = getDb(),
): Promise<CmsPostDetail | null> {
  const [row] = await db
    .select({
      id: posts.id,
      title: posts.title,
      slug: posts.slug,
      excerpt: posts.excerpt,
      content: posts.content,
      coverImageUrl: posts.coverImageUrl,
      coverImageAlt: posts.coverImageAlt,
      status: posts.status,
      categoryId: posts.categoryId,
      metaTitle: posts.metaTitle,
      metaDescription: posts.metaDescription,
      targetKeyword: posts.targetKeyword,
      canonicalUrl: posts.canonicalUrl,
      publishedAt: posts.publishedAt,
      createdAt: posts.createdAt,
      updatedAt: posts.updatedAt,
      authorId: users.id,
      authorName: users.name,
      categoryName: categories.name,
      categorySlug: categories.slug,
    })
    .from(posts)
    .innerJoin(users, eq(posts.authorId, users.id))
    .leftJoin(categories, eq(posts.categoryId, categories.id))
    .where(eq(posts.id, postId))
    .limit(1);

  if (!row) {
    return null;
  }

  const assignedTags = await db
    .select({ tagId: postTags.tagId })
    .from(postTags)
    .where(eq(postTags.postId, postId));

  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt,
    content: row.content,
    coverImageUrl: row.coverImageUrl,
    coverImageAlt: row.coverImageAlt,
    status: row.status,
    categoryId: row.categoryId,
    tagIds: assignedTags.map((t) => t.tagId),
    metaTitle: row.metaTitle,
    metaDescription: row.metaDescription,
    targetKeyword: row.targetKeyword,
    canonicalUrl: row.canonicalUrl,
    publishedAt: serializeDate(row.publishedAt),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    author: {
      id: row.authorId,
      name: row.authorName,
    },
    category:
      row.categoryId && row.categoryName && row.categorySlug
        ? { id: row.categoryId, name: row.categoryName, slug: row.categorySlug }
        : null,
  };
}

export interface SavePostResult {
  post: CmsPostDetail;
  redirectCreated: boolean;
  revalidation: RevalidationResult;
  keywordWarnings: DuplicateKeywordConflict[];
}

export async function createCmsPost(
  rawInput: Record<string, unknown>,
  actor: SessionUser,
  deps: PostMutationDeps = {},
): Promise<SavePostResult> {
  const db = deps.db ?? getDb();
  const revalidateFn = deps.revalidate ?? revalidatePostChange;
  const findDupKeyword = deps.findDuplicateKeyword ?? findDuplicateTargetKeyword;

  const targetStatus: PostStatus = isPostStatus(rawInput.status) ? rawInput.status : 'DRAFT';
  const schema = getPostSchemaForStatus(targetStatus);
  const parsed = schema.safeParse({ ...rawInput, status: targetStatus });

  if (!parsed.success) {
    const formatted = formatZodError(parsed.error);
    throw new CmsServiceError(formatted.message, 400, formatted.fieldErrors);
  }

  const data = parsed.data;
  const categorySlug = await ensureCategoryAndTagsExist(db, data.categoryId, data.tagIds);

  let finalSlug: string;
  if (data.slug && data.slug.trim().length > 0) {
    finalSlug = data.slug.trim();
    const [duplicate] = await db
      .select({ id: posts.id })
      .from(posts)
      .where(eq(posts.slug, finalSlug))
      .limit(1);
    if (duplicate) {
      throw new CmsServiceError(
        'URL slug này đã được sử dụng bởi một bài viết khác. Vui lòng đổi slug khác.',
        409,
        { slug: 'Slug đã tồn tại.' },
      );
    }
  } else {
    finalSlug = await generateUniqueDraftSlug(db, data.title);
  }

  const publishedAt =
    data.status === 'PUBLISHED' ? (data.publishedAt ?? new Date()) : (data.publishedAt ?? null);

  let createdPost: Post;
  try {
    createdPost = await db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(posts)
        .values({
          title: data.title,
          slug: finalSlug,
          excerpt: data.excerpt ?? null,
          content: data.content ?? null,
          coverImageUrl: data.coverImageUrl ?? null,
          coverImageAlt: data.coverImageAlt ?? null,
          status: data.status,
          authorId: actor.id,
          categoryId: data.categoryId ?? null,
          metaTitle: data.metaTitle ?? null,
          metaDescription: data.metaDescription ?? null,
          targetKeyword: data.targetKeyword ?? null,
          canonicalUrl: data.canonicalUrl ?? null,
          publishedAt,
        })
        .returning();

      if (!inserted) {
        throw new CmsServiceError('Không thể tạo bài viết mới.', 500);
      }

      if (data.tagIds.length > 0) {
        await tx
          .insert(postTags)
          .values(data.tagIds.map((tagId) => ({ postId: inserted.id, tagId })))
          .onConflictDoNothing();
      }

      return inserted;
    });
  } catch (error: unknown) {
    if (isPgUniqueViolation(error)) {
      throw new CmsServiceError(
        'URL slug này đã được sử dụng bởi một bài viết khác. Vui lòng đổi slug khác.',
        409,
        { slug: 'Slug đã tồn tại.' },
      );
    }
    throw error;
  }

  const keywordWarnings = createdPost.targetKeyword
    ? await findDupKeyword(db, createdPost.targetKeyword, createdPost.id)
    : [];

  const revalidation = await revalidateFn({
    previousStatus: null,
    nextStatus: createdPost.status,
    wasEverPublished: createdPost.status === 'PUBLISHED',
    slug: createdPost.slug,
    categorySlug,
  });

  const detail = await getCmsPostById(createdPost.id, db);
  if (!detail) {
    throw new CmsServiceError('Không tìm thấy bài viết vừa tạo.', 500);
  }

  return {
    post: detail,
    redirectCreated: false,
    revalidation,
    keywordWarnings,
  };
}

export async function updateCmsPost(
  postId: string,
  rawInput: Record<string, unknown>,
  deps: PostMutationDeps = {},
): Promise<SavePostResult> {
  const db = deps.db ?? getDb();
  const revalidateFn = deps.revalidate ?? revalidatePostChange;
  const slugRedirectFn = deps.updateSlugWithRedirect ?? updatePostSlugWithRedirect;
  const findDupKeyword = deps.findDuplicateKeyword ?? findDuplicateTargetKeyword;

  const existing = await getCmsPostById(postId, db);
  if (!existing) {
    throw new CmsServiceError('Không tìm thấy bài viết.', 404);
  }

  const quickStatusOnly = rawInput.quickStatusOnly === true;
  const mergedInput: Record<string, unknown> = quickStatusOnly
    ? {
        title: existing.title,
        slug: existing.slug,
        excerpt: existing.excerpt,
        content: existing.content,
        coverImageUrl: existing.coverImageUrl,
        coverImageAlt: existing.coverImageAlt,
        categoryId: existing.categoryId,
        tagIds: existing.tagIds,
        metaTitle: existing.metaTitle,
        metaDescription: existing.metaDescription,
        targetKeyword: existing.targetKeyword,
        canonicalUrl: existing.canonicalUrl,
        publishedAt: existing.publishedAt,
        status: rawInput.status,
      }
    : rawInput;

  const targetStatus: PostStatus = isPostStatus(mergedInput.status)
    ? mergedInput.status
    : existing.status;

  const schema = getPostSchemaForStatus(targetStatus);
  const parsed = schema.safeParse({ ...mergedInput, status: targetStatus });
  if (!parsed.success) {
    const formatted = formatZodError(parsed.error);
    throw new CmsServiceError(formatted.message, 400, formatted.fieldErrors);
  }

  const data = parsed.data;
  const oldCategorySlug = existing.category?.slug ?? null;
  const newCategorySlug = await ensureCategoryAndTagsExist(db, data.categoryId, data.tagIds);

  const nextSlug =
    data.slug && data.slug.trim().length > 0 ? data.slug.trim() : existing.slug;
  const slugChanged = nextSlug !== existing.slug;

  if (slugChanged) {
    const [collision] = await db
      .select({ id: posts.id })
      .from(posts)
      .where(and(eq(posts.slug, nextSlug), ne(posts.id, postId)))
      .limit(1);
    if (collision) {
      throw new CmsServiceError(
        'URL slug này đã được sử dụng bởi một bài viết khác. Vui lòng chọn slug khác.',
        409,
        { slug: 'Slug đã tồn tại.' },
      );
    }
  }

  const wasEverPublished = existing.status === 'PUBLISHED' || existing.publishedAt !== null;
  let redirectCreated = false;

  try {
    if (slugChanged && wasEverPublished) {
      const slugResult = await slugRedirectFn(db, {
        postId,
        newSlug: nextSlug,
      });
      if (!slugResult) {
        throw new CmsServiceError('Không tìm thấy bài viết để cập nhật slug.', 404);
      }
      redirectCreated = slugResult.redirectCreated;
    }

    const existingPublishedDate = existing.publishedAt ? new Date(existing.publishedAt) : null;
    const nextPublishedAt =
      data.status === 'PUBLISHED'
        ? (data.publishedAt ?? existingPublishedDate ?? new Date())
        : existingPublishedDate;

    await db.transaction(async (tx) => {
      await tx
        .update(posts)
        .set({
          title: data.title,
          slug: nextSlug,
          excerpt: data.excerpt ?? null,
          content: data.content ?? null,
          coverImageUrl: data.coverImageUrl ?? null,
          coverImageAlt: data.coverImageAlt ?? null,
          status: data.status,
          categoryId: data.categoryId ?? null,
          metaTitle: data.metaTitle ?? null,
          metaDescription: data.metaDescription ?? null,
          targetKeyword: data.targetKeyword ?? null,
          canonicalUrl: data.canonicalUrl ?? null,
          publishedAt: nextPublishedAt,
          updatedAt: new Date(),
        })
        .where(eq(posts.id, postId));

      await tx.delete(postTags).where(eq(postTags.postId, postId));
      if (data.tagIds.length > 0) {
        await tx
          .insert(postTags)
          .values(data.tagIds.map((tagId) => ({ postId, tagId })))
          .onConflictDoNothing();
      }
    });
  } catch (error: unknown) {
    if (isPgUniqueViolation(error)) {
      throw new CmsServiceError(
        'URL slug này đã được sử dụng bởi một bài viết khác. Vui lòng chọn slug khác.',
        409,
        { slug: 'Slug đã tồn tại.' },
      );
    }
    throw error;
  }

  const updated = await getCmsPostById(postId, db);
  if (!updated) {
    throw new CmsServiceError('Không tìm thấy bài viết sau khi cập nhật.', 500);
  }

  const keywordWarnings = updated.targetKeyword
    ? await findDupKeyword(db, updated.targetKeyword, updated.id)
    : [];

  const revalidation = await revalidateFn({
    previousStatus: existing.status,
    nextStatus: updated.status,
    wasEverPublished,
    slug: updated.slug,
    oldSlug: slugChanged ? existing.slug : null,
    categorySlug: newCategorySlug ?? oldCategorySlug,
    oldCategorySlug,
  });

  return {
    post: updated,
    redirectCreated,
    revalidation,
    keywordWarnings,
  };
}

export async function deleteCmsPost(
  postId: string,
  deps: Pick<PostMutationDeps, 'db' | 'revalidate'> = {},
): Promise<{ deletedId: string; revalidation: RevalidationResult }> {
  const db = deps.db ?? getDb();
  const revalidateFn = deps.revalidate ?? revalidatePostChange;

  const [existing] = await db
    .select({
      id: posts.id,
      slug: posts.slug,
      status: posts.status,
      publishedAt: posts.publishedAt,
      categoryId: posts.categoryId,
    })
    .from(posts)
    .where(eq(posts.id, postId))
    .limit(1);

  if (!existing) {
    throw new CmsServiceError('Không tìm thấy bài viết để xóa.', 404);
  }

  const categorySlug = await resolveCategorySlug(db, existing.categoryId);

  await db.delete(posts).where(eq(posts.id, postId));

  const revalidation = await revalidateFn({
    previousStatus: existing.status,
    nextStatus: null,
    wasEverPublished: existing.status === 'PUBLISHED' || existing.publishedAt !== null,
    slug: existing.slug,
    categorySlug,
    deleted: true,
  });

  return {
    deletedId: postId,
    revalidation,
  };
}

export async function countPostsForKeywordCheck(
  keyword: string,
  excludePostId?: string,
  db: Database = getDb(),
): Promise<DuplicateKeywordConflict[]> {
  return findDuplicateTargetKeyword(db, keyword, excludePostId);
}

export async function checkSlugExists(
  slug: string,
  excludePostId?: string,
  db: Database = getDb(),
): Promise<boolean> {
  const conditions = [eq(posts.slug, slug)];
  if (excludePostId) {
    conditions.push(ne(posts.id, excludePostId));
  }
  const [found] = await db
    .select({ id: sql<string>`${posts.id}` })
    .from(posts)
    .where(and(...conditions))
    .limit(1);
  return Boolean(found);
}
