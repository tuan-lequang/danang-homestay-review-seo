import { findRedirectByPath, type Database } from '@danang/db';

export interface ResolvedRedirect {
  toPath: string;
  statusCode: number;
}

export function normalizeRedirectPath(rawPath: string): string {
  const trimmed = rawPath.trim();
  if (!trimmed) {
    return '/';
  }
  const withLeadingSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  if (withLeadingSlash.length > 1 && withLeadingSlash.endsWith('/')) {
    return withLeadingSlash.replace(/\/+$/, '');
  }
  return withLeadingSlash;
}

export function isSafeInternalRedirectPath(rawPath: string): boolean {
  const trimmed = rawPath.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return false;
  }
  if (trimmed.includes('\\')) {
    return false;
  }
  for (let i = 0; i < trimmed.length; i += 1) {
    const code = trimmed.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      return false;
    }
  }
  return true;
}

/**
 * Looks up a redirect record in PostgreSQL and validates that the target
 * is a safe internal path that does not loop back onto itself.
 */
export async function resolveSafeRedirectTarget(
  db: Database,
  rawPath: string,
): Promise<ResolvedRedirect | null> {
  const normalizedFromPath = normalizeRedirectPath(rawPath);
  const match = await findRedirectByPath(db, normalizedFromPath);
  if (!match) {
    return null;
  }

  if (!isSafeInternalRedirectPath(match.toPath)) {
    return null;
  }

  const normalizedToPath = normalizeRedirectPath(match.toPath);
  if (normalizedToPath === normalizedFromPath) {
    return null;
  }

  return {
    toPath: normalizedToPath,
    statusCode: match.statusCode,
  };
}
