import crypto from 'node:crypto';
import { buildPostPath, type RevalidatePayload } from '@danang/shared';
import { buildCategoryPath } from './site-config';

/**
 * Constant-time secret verification using SHA-256 digests + `crypto.timingSafeEqual`
 * so mismatched lengths never leak timing information or throw RangeError.
 */
export function verifyRevalidateSecret(
  providedSecret: string | null | undefined,
  expectedSecret: string | null | undefined,
): boolean {
  const normalizedProvided = providedSecret?.trim() ?? '';
  const normalizedExpected = expectedSecret?.trim() ?? '';

  if (normalizedProvided.length === 0 || normalizedExpected.length === 0) {
    return false;
  }

  const providedDigest = crypto.createHash('sha256').update(normalizedProvided, 'utf8').digest();
  const expectedDigest = crypto.createHash('sha256').update(normalizedExpected, 'utf8').digest();

  return crypto.timingSafeEqual(providedDigest, expectedDigest);
}

export function buildRevalidatePaths(payload: RevalidatePayload): string[] {
  const paths: string[] = ['/', buildPostPath(payload.slug)];

  if (payload.oldSlug) {
    paths.push(buildPostPath(payload.oldSlug));
  }

  if (payload.categorySlug) {
    paths.push(buildCategoryPath(payload.categorySlug));
  }

  paths.push('/sitemap.xml');

  return Array.from(new Set(paths));
}
