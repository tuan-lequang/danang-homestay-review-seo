import { z } from 'zod';
import { SEO_LIMITS, type PostStatus } from '../constants/enums.js';
import { SLUG_REGEX } from '../seo/slugify.js';

export function isSafeHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isSafeHttpOrRelativeUrl(value: string): boolean {
  if (value.startsWith('/') && !value.startsWith('//')) {
    return true;
  }
  return isSafeHttpUrl(value);
}

export function hasNonEmptyHtmlText(html: string): boolean {
  const plainText = html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .trim();
  return plainText.length > 0;
}

const emptyStringToNull = (value: unknown): unknown => {
  if (typeof value === 'string' && value.trim() === '') {
    return null;
  }
  return value;
};

const optionalNullableText = (maxLength: number) =>
  z.preprocess(
    emptyStringToNull,
    z.string().trim().max(maxLength).nullable().optional(),
  );

const optionalNullableSlug = z.preprocess(
  emptyStringToNull,
  z
    .string()
    .trim()
    .max(255)
    .regex(SLUG_REGEX, 'Slug phải ở dạng kebab-case không dấu (a-z, 0-9, -)')
    .nullable()
    .optional(),
);

const optionalNullableCoverUrl = z.preprocess(
  emptyStringToNull,
  z
    .string()
    .trim()
    .refine(
      isSafeHttpOrRelativeUrl,
      'URL ảnh cover phải là đường dẫn tương đối (/...) hoặc http(s):// hợp lệ',
    )
    .nullable()
    .optional(),
);

const optionalNullableCanonicalUrl = z.preprocess(
  emptyStringToNull,
  z
    .string()
    .trim()
    .refine(isSafeHttpUrl, 'Canonical URL phải là đường dẫn http(s):// hợp lệ')
    .nullable()
    .optional(),
);

const optionalNullableUuid = z.preprocess(
  emptyStringToNull,
  z.string().uuid('ID danh mục không hợp lệ').nullable().optional(),
);

const uniqueTagIdsSchema = z
  .array(z.string().uuid('ID thẻ không hợp lệ'))
  .default([])
  .transform((ids) => Array.from(new Set(ids)));

const optionalNullableDate = z.preprocess(
  emptyStringToNull,
  z.coerce.date().nullable().optional(),
);

/**
 * Validation schema for saving a DRAFT post:
 * Only `title` is required; SEO fields, slug, cover image, excerpt, content, and category may be omitted.
 */
export const draftPostSchema = z.object({
  status: z.literal('DRAFT').default('DRAFT'),
  title: z
    .string()
    .trim()
    .min(1, 'Tiêu đề bài viết không được để trống')
    .max(255, 'Tiêu đề không vượt quá 255 ký tự'),
  slug: optionalNullableSlug,
  excerpt: optionalNullableText(500),
  content: z.preprocess(emptyStringToNull, z.string().nullable().optional()),
  coverImageUrl: optionalNullableCoverUrl,
  coverImageAlt: optionalNullableText(255),
  categoryId: optionalNullableUuid,
  tagIds: uniqueTagIdsSchema,
  metaTitle: optionalNullableText(SEO_LIMITS.META_TITLE_MAX_HARD),
  metaDescription: optionalNullableText(SEO_LIMITS.META_DESCRIPTION_MAX_HARD),
  targetKeyword: optionalNullableText(160),
  canonicalUrl: optionalNullableCanonicalUrl,
  publishedAt: optionalNullableDate,
});

/**
 * Validation schema for publishing a PUBLISHED post:
 * Requires title, valid kebab-case slug, excerpt, non-empty HTML content, cover image + alt,
 * category, meta_title, and meta_description.
 */
export const publishedPostSchema = z.object({
  status: z.literal('PUBLISHED'),
  title: z
    .string()
    .trim()
    .min(1, 'Tiêu đề bài viết không được để trống')
    .max(255, 'Tiêu đề không vượt quá 255 ký tự'),
  slug: z
    .string()
    .trim()
    .min(1, 'URL slug là bắt buộc khi xuất bản')
    .max(255, 'URL slug không vượt quá 255 ký tự')
    .regex(SLUG_REGEX, 'Slug phải ở dạng kebab-case không dấu (a-z, 0-9, -)'),
  excerpt: z
    .string()
    .trim()
    .min(10, 'Mô tả ngắn cần tối thiểu 10 ký tự khi xuất bản')
    .max(500, 'Mô tả ngắn không vượt quá 500 ký tự'),
  content: z
    .string()
    .trim()
    .min(1, 'Nội dung bài viết là bắt buộc khi xuất bản')
    .refine(hasNonEmptyHtmlText, 'Nội dung bài viết không được chỉ chứa thẻ HTML rỗng'),
  coverImageUrl: z
    .string()
    .trim()
    .min(1, 'Ảnh đại diện (cover) là bắt buộc khi xuất bản')
    .refine(
      isSafeHttpOrRelativeUrl,
      'URL ảnh cover phải là đường dẫn tương đối (/...) hoặc http(s):// hợp lệ',
    ),
  coverImageAlt: z
    .string()
    .trim()
    .min(1, 'Văn bản thay thế (alt) của ảnh cover là bắt buộc khi xuất bản')
    .max(255, 'Alt ảnh không vượt quá 255 ký tự'),
  categoryId: z.string().uuid('Danh mục là bắt buộc khi xuất bản'),
  tagIds: uniqueTagIdsSchema,
  metaTitle: z
    .string()
    .trim()
    .min(1, 'Meta Title là bắt buộc khi xuất bản')
    .max(
      SEO_LIMITS.META_TITLE_MAX_HARD,
      `Meta Title không vượt quá ${SEO_LIMITS.META_TITLE_MAX_HARD} ký tự`,
    ),
  metaDescription: z
    .string()
    .trim()
    .min(1, 'Meta Description là bắt buộc khi xuất bản')
    .max(
      SEO_LIMITS.META_DESCRIPTION_MAX_HARD,
      `Meta Description không vượt quá ${SEO_LIMITS.META_DESCRIPTION_MAX_HARD} ký tự`,
    ),
  targetKeyword: optionalNullableText(160),
  canonicalUrl: optionalNullableCanonicalUrl,
  publishedAt: optionalNullableDate,
});

export const archivedPostSchema = draftPostSchema.extend({
  status: z.literal('ARCHIVED'),
});

export type DraftPostInput = z.input<typeof draftPostSchema>;
export type DraftPostData = z.output<typeof draftPostSchema>;
export type PublishedPostInput = z.input<typeof publishedPostSchema>;
export type PublishedPostData = z.output<typeof publishedPostSchema>;
export type ArchivedPostInput = z.input<typeof archivedPostSchema>;
export type ArchivedPostData = z.output<typeof archivedPostSchema>;

export function getPostSchemaForStatus(status: PostStatus) {
  switch (status) {
    case 'PUBLISHED':
      return publishedPostSchema;
    case 'ARCHIVED':
      return archivedPostSchema;
    case 'DRAFT':
    default:
      return draftPostSchema;
  }
}
