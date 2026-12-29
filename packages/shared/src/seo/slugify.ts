export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * Convert Vietnamese text into an ASCII kebab-case URL slug (`a-z`, `0-9`, `-`).
 * Explicitly maps `đ`/`Đ` because Unicode NFD does not decompose them.
 */
export function slugifyVietnamese(input: string): string {
  return input
    .trim()
    .replace(/[đĐ]/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const slugify = slugifyVietnamese;

export function isValidSlug(slug: string): boolean {
  return SLUG_REGEX.test(slug);
}

/**
 * Normalize a Vietnamese target keyword for consistent cannibalization checks.
 */
export function normalizeTargetKeyword(keyword: string): string {
  return keyword.normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
}
