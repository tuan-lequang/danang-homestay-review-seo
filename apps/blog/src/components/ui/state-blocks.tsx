import Link from 'next/link';

interface EmptyStateProps {
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}

export function EmptyState({
  title,
  description,
  actionHref,
  actionLabel,
}: EmptyStateProps) {
  return (
    <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-14 text-center">
      <p className="font-serif text-xl font-bold text-ink">{title}</p>
      <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-ink-muted">
        {description}
      </p>
      {actionHref && actionLabel ? (
        <div className="mt-6">
          <Link
            href={actionHref}
            className="inline-flex items-center rounded-lg bg-ocean px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-ocean-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
          >
            {actionLabel}
          </Link>
        </div>
      ) : null}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Không thể tải dữ liệu lúc này',
  description = 'Kết nối đến hệ thống đang tạm gián đoạn. Vui lòng thử tải lại trang sau giây lát.',
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="mx-auto max-w-xl rounded-2xl border border-danger/25 bg-surface px-6 py-12 text-center"
    >
      <p className="inline-flex rounded-full bg-danger-soft px-3 py-1 text-xs font-semibold text-danger">
        Lỗi tải trang
      </p>
      <h1 className="mt-4 font-serif text-2xl font-bold text-ink">{title}</h1>
      <p className="mt-2.5 text-sm leading-relaxed text-ink-muted">{description}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center rounded-lg bg-ocean px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-ocean-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
          >
            Thử lại
          </button>
        ) : null}
        <Link
          href="/"
          className="inline-flex items-center rounded-lg border border-border bg-surface px-4 py-2.5 text-sm font-medium text-ink transition-colors hover:border-ocean hover:text-ocean focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
        >
          Về trang chủ
        </Link>
      </div>
    </div>
  );
}

export function PostCardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Đang tải danh sách bài viết"
      className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-xl border border-border bg-surface"
        >
          <div className="aspect-[16/10] w-full animate-pulse bg-surface-muted" />
          <div className="space-y-3 p-5">
            <div className="flex items-center justify-between gap-4">
              <div className="h-5 w-28 animate-pulse rounded-full bg-surface-muted" />
              <div className="h-4 w-20 animate-pulse rounded bg-surface-muted" />
            </div>
            <div className="space-y-2">
              <div className="h-5 w-full animate-pulse rounded bg-surface-muted" />
              <div className="h-5 w-4/5 animate-pulse rounded bg-surface-muted" />
            </div>
            <div className="space-y-1.5 pt-1">
              <div className="h-3.5 w-full animate-pulse rounded bg-surface-muted" />
              <div className="h-3.5 w-11/12 animate-pulse rounded bg-surface-muted" />
              <div className="h-3.5 w-2/3 animate-pulse rounded bg-surface-muted" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
