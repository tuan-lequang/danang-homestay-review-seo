import { categories, getDb, postTags, posts, tags, type Database } from '@danang/db';
import { SLUG_REGEX, slugifyVietnamese } from '@danang/shared';
import { asc, count, eq } from 'drizzle-orm';
import { z } from 'zod';
import { formatZodError, isPgUniqueViolation } from '../http';
import { CmsServiceError } from './posts';

const emptyToUndefined = (val: unknown) =>
  typeof val === 'string' && val.trim() === '' ? undefined : val;

const categoryInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Tên danh mục không được để trống')
    .max(120, 'Tên danh mục không vượt quá 120 ký tự'),
  slug: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .trim()
      .max(140, 'Slug danh mục không vượt quá 140 ký tự')
      .regex(SLUG_REGEX, 'Slug phải ở dạng kebab-case không dấu (a-z, 0-9, -)')
      .optional(),
  ),
  description: z.preprocess(
    (v) => (typeof v === 'string' && v.trim() === '' ? null : v),
    z.string().trim().max(500, 'Mô tả không vượt quá 500 ký tự').nullable().optional(),
  ),
});

const tagInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Tên thẻ (tag) không được để trống')
    .max(100, 'Tên thẻ không vượt quá 100 ký tự'),
  slug: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .trim()
      .max(120, 'Slug thẻ không vượt quá 120 ký tự')
      .regex(SLUG_REGEX, 'Slug phải ở dạng kebab-case không dấu (a-z, 0-9, -)')
      .optional(),
  ),
});

export interface CategoryWithCount {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  postCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface TagWithCount {
  id: string;
  name: string;
  slug: string;
  postCount: number;
  createdAt: string;
}

export async function listCategoriesWithCounts(
  db: Database = getDb(),
): Promise<CategoryWithCount[]> {
  const [catRows, countRows] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.name)),
    db
      .select({
        categoryId: posts.categoryId,
        total: count(),
      })
      .from(posts)
      .groupBy(posts.categoryId),
  ]);

  const countMap = new Map<string, number>();
  for (const row of countRows) {
    if (row.categoryId) {
      countMap.set(row.categoryId, Number(row.total ?? 0));
    }
  }

  return catRows.map((cat) => ({
    id: cat.id,
    name: cat.name,
    slug: cat.slug,
    description: cat.description,
    postCount: countMap.get(cat.id) ?? 0,
    createdAt: cat.createdAt.toISOString(),
    updatedAt: cat.updatedAt.toISOString(),
  }));
}

export async function createCategory(
  rawInput: unknown,
  db: Database = getDb(),
): Promise<CategoryWithCount> {
  const parsed = categoryInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    const formatted = formatZodError(parsed.error);
    throw new CmsServiceError(formatted.message, 400, formatted.fieldErrors);
  }

  const slug = parsed.data.slug ?? slugifyVietnamese(parsed.data.name);
  if (!slug || !SLUG_REGEX.test(slug)) {
    throw new CmsServiceError('Không thể tự tạo slug hợp lệ từ tên danh mục. Vui lòng nhập slug.', 400, {
      slug: 'Slug không hợp lệ.',
    });
  }

  try {
    const [created] = await db
      .insert(categories)
      .values({
        name: parsed.data.name,
        slug,
        description: parsed.data.description ?? null,
      })
      .returning();

    if (!created) {
      throw new CmsServiceError('Không thể tạo danh mục mới.', 500);
    }

    return {
      id: created.id,
      name: created.name,
      slug: created.slug,
      description: created.description,
      postCount: 0,
      createdAt: created.createdAt.toISOString(),
      updatedAt: created.updatedAt.toISOString(),
    };
  } catch (error: unknown) {
    if (isPgUniqueViolation(error)) {
      throw new CmsServiceError('Slug danh mục này đã tồn tại.', 409, {
        slug: 'Slug đã tồn tại.',
      });
    }
    throw error;
  }
}

export async function updateCategory(
  id: string,
  rawInput: unknown,
  db: Database = getDb(),
): Promise<CategoryWithCount> {
  const parsed = categoryInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    const formatted = formatZodError(parsed.error);
    throw new CmsServiceError(formatted.message, 400, formatted.fieldErrors);
  }

  const slug = parsed.data.slug ?? slugifyVietnamese(parsed.data.name);
  if (!slug || !SLUG_REGEX.test(slug)) {
    throw new CmsServiceError('Slug danh mục không hợp lệ.', 400, { slug: 'Slug không hợp lệ.' });
  }

  try {
    const [updated] = await db
      .update(categories)
      .set({
        name: parsed.data.name,
        slug,
        description: parsed.data.description ?? null,
        updatedAt: new Date(),
      })
      .where(eq(categories.id, id))
      .returning();

    if (!updated) {
      throw new CmsServiceError('Không tìm thấy danh mục.', 404);
    }

    const [postCountRow] = await db
      .select({ total: count() })
      .from(posts)
      .where(eq(posts.categoryId, id));

    return {
      id: updated.id,
      name: updated.name,
      slug: updated.slug,
      description: updated.description,
      postCount: Number(postCountRow?.total ?? 0),
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
  } catch (error: unknown) {
    if (isPgUniqueViolation(error)) {
      throw new CmsServiceError('Slug danh mục này đã tồn tại.', 409, {
        slug: 'Slug đã tồn tại.',
      });
    }
    throw error;
  }
}

export async function deleteCategory(id: string, db: Database = getDb()): Promise<void> {
  const [deleted] = await db
    .delete(categories)
    .where(eq(categories.id, id))
    .returning({ id: categories.id });
  if (!deleted) {
    throw new CmsServiceError('Không tìm thấy danh mục cần xóa.', 404);
  }
}

export async function listTagsWithCounts(db: Database = getDb()): Promise<TagWithCount[]> {
  const [tagRows, countRows] = await Promise.all([
    db.select().from(tags).orderBy(asc(tags.name)),
    db
      .select({
        tagId: postTags.tagId,
        total: count(),
      })
      .from(postTags)
      .groupBy(postTags.tagId),
  ]);

  const countMap = new Map<string, number>();
  for (const row of countRows) {
    countMap.set(row.tagId, Number(row.total ?? 0));
  }

  return tagRows.map((tag) => ({
    id: tag.id,
    name: tag.name,
    slug: tag.slug,
    postCount: countMap.get(tag.id) ?? 0,
    createdAt: tag.createdAt.toISOString(),
  }));
}

export async function createTag(
  rawInput: unknown,
  options: { returnExistingOnConflict?: boolean } = {},
  db: Database = getDb(),
): Promise<{ tag: TagWithCount; existed: boolean }> {
  const parsed = tagInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    const formatted = formatZodError(parsed.error);
    throw new CmsServiceError(formatted.message, 400, formatted.fieldErrors);
  }

  const slug = parsed.data.slug ?? slugifyVietnamese(parsed.data.name);
  if (!slug || !SLUG_REGEX.test(slug)) {
    throw new CmsServiceError('Không thể tự tạo slug hợp lệ từ tên tag.', 400, {
      slug: 'Slug không hợp lệ.',
    });
  }

  if (options.returnExistingOnConflict) {
    const [existing] = await db
      .select()
      .from(tags)
      .where(eq(tags.slug, slug))
      .limit(1);
    if (existing) {
      return {
        tag: {
          id: existing.id,
          name: existing.name,
          slug: existing.slug,
          postCount: 0,
          createdAt: existing.createdAt.toISOString(),
        },
        existed: true,
      };
    }
  }

  try {
    const [created] = await db
      .insert(tags)
      .values({
        name: parsed.data.name,
        slug,
      })
      .returning();

    if (!created) {
      throw new CmsServiceError('Không thể tạo tag mới.', 500);
    }

    return {
      tag: {
        id: created.id,
        name: created.name,
        slug: created.slug,
        postCount: 0,
        createdAt: created.createdAt.toISOString(),
      },
      existed: false,
    };
  } catch (error: unknown) {
    if (isPgUniqueViolation(error)) {
      if (options.returnExistingOnConflict) {
        const [existing] = await db.select().from(tags).where(eq(tags.slug, slug)).limit(1);
        if (existing) {
          return {
            tag: {
              id: existing.id,
              name: existing.name,
              slug: existing.slug,
              postCount: 0,
              createdAt: existing.createdAt.toISOString(),
            },
            existed: true,
          };
        }
      }
      throw new CmsServiceError('Tag với slug này đã tồn tại.', 409, {
        slug: 'Tag đã tồn tại.',
      });
    }
    throw error;
  }
}

export async function updateTag(
  id: string,
  rawInput: unknown,
  db: Database = getDb(),
): Promise<TagWithCount> {
  const parsed = tagInputSchema.safeParse(rawInput);
  if (!parsed.success) {
    const formatted = formatZodError(parsed.error);
    throw new CmsServiceError(formatted.message, 400, formatted.fieldErrors);
  }

  const slug = parsed.data.slug ?? slugifyVietnamese(parsed.data.name);
  if (!slug || !SLUG_REGEX.test(slug)) {
    throw new CmsServiceError('Slug tag không hợp lệ.', 400, { slug: 'Slug không hợp lệ.' });
  }

  try {
    const [updated] = await db
      .update(tags)
      .set({
        name: parsed.data.name,
        slug,
      })
      .where(eq(tags.id, id))
      .returning();

    if (!updated) {
      throw new CmsServiceError('Không tìm thấy tag.', 404);
    }

    const [postCountRow] = await db
      .select({ total: count() })
      .from(postTags)
      .where(eq(postTags.tagId, id));

    return {
      id: updated.id,
      name: updated.name,
      slug: updated.slug,
      postCount: Number(postCountRow?.total ?? 0),
      createdAt: updated.createdAt.toISOString(),
    };
  } catch (error: unknown) {
    if (isPgUniqueViolation(error)) {
      throw new CmsServiceError('Tag với slug này đã tồn tại.', 409, {
        slug: 'Slug đã tồn tại.',
      });
    }
    throw error;
  }
}

export async function deleteTag(id: string, db: Database = getDb()): Promise<void> {
  const [deleted] = await db
    .delete(tags)
    .where(eq(tags.id, id))
    .returning({ id: tags.id });
  if (!deleted) {
    throw new CmsServiceError('Không tìm thấy tag cần xóa.', 404);
  }
}
