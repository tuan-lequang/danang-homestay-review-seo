import Link from 'next/link';
import type { Tag } from '@danang/db';

interface TagFilterBarProps {
  tags: readonly Tag[];
  activeTagSlug?: string;
}

export function TagFilterBar({ tags, activeTagSlug }: TagFilterBarProps) {
  if (tags.length === 0) {
    return null;
  }

  return (
    <div className="mt-5 flex items-center gap-2.5">
      <span className="shrink-0 text-xs font-semibold tracking-wide text-ink-muted uppercase">
        Chủ đề:
      </span>
      <nav
        aria-label="Lọc nhanh theo thẻ chủ đề"
        className="no-scrollbar flex flex-nowrap items-center gap-2 overflow-x-auto py-0.5"
      >
        <Link
          href="/"
          aria-current={!activeTagSlug ? 'page' : undefined}
          className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean ${
            !activeTagSlug
              ? 'border-ocean bg-ocean text-white'
              : 'border-border bg-surface text-ink-muted hover:border-ocean hover:text-ocean'
          }`}
        >
          Tất cả
        </Link>
        {tags.map((tag) => {
          const isActive = activeTagSlug === tag.slug;
          return (
            <Link
              key={tag.id}
              href={`/?tag=${encodeURIComponent(tag.slug)}`}
              aria-current={isActive ? 'page' : undefined}
              className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean ${
                isActive
                  ? 'border-ocean bg-ocean text-white'
                  : 'border-border bg-surface text-ink-muted hover:border-ocean hover:text-ocean'
              }`}
            >
              #{tag.name}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
