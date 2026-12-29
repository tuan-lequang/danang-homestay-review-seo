export const USER_ROLES = ['ADMIN', 'EDITOR'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const POST_STATUSES = ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const;
export type PostStatus = (typeof POST_STATUSES)[number];

export const POST_URL_PREFIX = '/bai-viet' as const;

export const RELATED_POSTS_DEFAULT_LIMIT = 3;

export const SEO_LIMITS = {
  META_TITLE_MIN_RECOMMENDED: 50,
  META_TITLE_MAX_RECOMMENDED: 60,
  META_TITLE_MAX_HARD: 120,
  META_DESCRIPTION_MIN_RECOMMENDED: 140,
  META_DESCRIPTION_MAX_RECOMMENDED: 160,
  META_DESCRIPTION_MAX_HARD: 320,
} as const;

export const MEDIA_LIMITS = {
  MAX_FILE_SIZE_BYTES: 5 * 1024 * 1024,
  ALLOWED_IMAGE_MIME_TYPES: ['image/jpeg', 'image/png', 'image/webp'] as const,
} as const;

export type AllowedImageMimeType = (typeof MEDIA_LIMITS.ALLOWED_IMAGE_MIME_TYPES)[number];

export function buildPostPath(slug: string): string {
  const normalizedSlug = slug.trim().replace(/^\/+/, '');
  return `${POST_URL_PREFIX}/${normalizedSlug}`;
}

export function buildCanonicalPostUrl(siteUrl: string, slug: string): string {
  const normalizedBase = siteUrl.trim().replace(/\/+$/, '');
  return `${normalizedBase}${buildPostPath(slug)}`;
}
