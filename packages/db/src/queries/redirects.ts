import { eq } from 'drizzle-orm';
import type { Database } from '../client.js';
import { redirects, type Redirect } from '../schema/redirects.js';

function normalizePath(rawPath: string): string {
  const trimmed = rawPath.trim();
  const withLeadingSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  if (withLeadingSlash.length > 1 && withLeadingSlash.endsWith('/')) {
    return withLeadingSlash.replace(/\/+$/, '');
  }
  return withLeadingSlash;
}

export async function findRedirectByPath(
  db: Database,
  rawPath: string,
): Promise<Redirect | null> {
  const normalized = normalizePath(rawPath);
  const [match] = await db
    .select()
    .from(redirects)
    .where(eq(redirects.fromPath, normalized))
    .limit(1);

  return match ?? null;
}
