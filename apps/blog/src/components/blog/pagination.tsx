import Link from 'next/link';

interface PaginationProps {
  basePath: string;
  currentPage: number;
  hasPrevPage: boolean;
  hasNextPage: boolean;
  extraQuery?: Record<string, string | undefined>;
}

function buildPageHref(
  basePath: string,
  targetPage: number,
  extraQuery?: Record<string, string | undefined>,
): string {
  const params = new URLSearchParams();

  if (extraQuery) {
    for (const [key, value] of Object.entries(extraQuery)) {
      if (value && value.trim().length > 0) {
        params.set(key, value.trim());
      }
    }
  }

  if (targetPage > 1) {
    params.set('page', String(targetPage));
  }

  const queryString = params.toString();
  return queryString ? `${basePath}?${queryString}` : basePath;
}

export function Pagination({
  basePath,
  currentPage,
  hasPrevPage,
  hasNextPage,
  extraQuery,
}: PaginationProps) {
  if (!hasPrevPage && !hasNextPage) {
    return null;
  }

  const prevHref = buildPageHref(basePath, currentPage - 1, extraQuery);
  const nextHref = buildPageHref(basePath, currentPage + 1, extraQuery);

  return (
    <nav
      aria-label="Phân trang bài viết"
      className="mt-12 flex items-center justify-between gap-4 border-t border-border pt-8"
    >
      {hasPrevPage ? (
        <Link
          href={prevHref}
          rel="prev"
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-ocean hover:text-ocean focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
        >
          <span aria-hidden="true">←</span>
          <span>Trang trước</span>
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className="inline-flex cursor-not-allowed items-center gap-2 rounded-lg border border-border/70 bg-surface-muted px-4 py-2 text-sm font-medium text-ink-muted/60"
        >
          <span aria-hidden="true">←</span>
          <span>Trang trước</span>
        </span>
      )}

      <span className="text-sm font-medium text-ink-muted">Trang {currentPage}</span>

      {hasNextPage ? (
        <Link
          href={nextHref}
          rel="next"
          className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-ocean hover:text-ocean focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
        >
          <span>Trang sau</span>
          <span aria-hidden="true">→</span>
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className="inline-flex cursor-not-allowed items-center gap-2 rounded-lg border border-border/70 bg-surface-muted px-4 py-2 text-sm font-medium text-ink-muted/60"
        >
          <span>Trang sau</span>
          <span aria-hidden="true">→</span>
        </span>
      )}
    </nav>
  );
}
