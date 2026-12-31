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
    <div className="rounded-sm border border-border bg-surface px-6 py-14 text-center">
      <p className="font-serif text-xl font-normal text-ink">{title}</p>
      <p className="mx-auto mt-2.5 max-w-md text-sm leading-relaxed text-ink-muted">
        {description}
      </p>
      {actionHref && actionLabel ? (
        <div className="mt-6">
          <Link
            href={actionHref}
            className="inline-flex items-center rounded-sm bg-accent px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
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
  title = 'Không thể tải nội dung lúc này',
  description = 'Kết nối đến dữ liệu đang tạm gián đoạn. Vui lòng thử tải lại trang sau giây lát hoặc quay về trang chủ.',
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="mx-auto max-w-xl rounded-sm border border-border border-t-2 border-t-accent bg-surface px-6 py-12 text-center sm:px-8"
    >
      <p className="text-[11px] font-medium tracking-[0.14em] text-accent uppercase">
        Gián đoạn kết nối
      </p>
      <h1 className="mt-3 font-serif text-2xl font-normal tracking-[-0.015em] text-ink sm:text-3xl">
        {title}
      </h1>
      <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
        {description}
      </p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center rounded-sm bg-ink px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            Thử lại
          </button>
        ) : null}
        <Link
          href="/"
          className="inline-flex items-center rounded-sm border border-border bg-surface px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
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
      className="grid grid-cols-1 gap-x-8 gap-y-11 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="flex flex-col">
          <div className="aspect-[16/10] w-full animate-pulse rounded-sm bg-surface-muted" />
          <div className="space-y-2.5 pt-4">
            <div className="h-3 w-24 animate-pulse rounded-sm bg-surface-muted" />
            <div className="space-y-2 pt-0.5">
              <div className="h-5 w-full animate-pulse rounded-sm bg-surface-muted" />
              <div className="h-5 w-4/5 animate-pulse rounded-sm bg-surface-muted" />
            </div>
            <div className="space-y-1.5 pt-1">
              <div className="h-3.5 w-full animate-pulse rounded-sm bg-surface-muted" />
              <div className="h-3.5 w-11/12 animate-pulse rounded-sm bg-surface-muted" />
            </div>
            <div className="border-t border-border/70 pt-3">
              <div className="h-3 w-36 animate-pulse rounded-sm bg-surface-muted" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
