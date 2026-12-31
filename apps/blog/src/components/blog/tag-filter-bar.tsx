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
    <div className="flex items-center gap-3 border-y border-border py-3">
      <span className="shrink-0 text-[11px] font-medium tracking-[0.12em] text-ink-muted uppercase">
        Chủ đề
      </span>
      <span aria-hidden="true" className="h-3.5 w-px shrink-0 bg-border" />
      <nav
        aria-label="Lọc nhanh theo thẻ chủ đề"
        className="no-scrollbar flex flex-nowrap items-center gap-1 overflow-x-auto"
      >
        <Link
          href="/"
          aria-current={!activeTagSlug ? 'page' : undefined}
          className={`shrink-0 whitespace-nowrap rounded-sm px-2.5 py-1 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
            !activeTagSlug
              ? 'bg-accent-soft font-medium text-accent'
              : 'text-ink-muted hover:text-ink'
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
              className={`shrink-0 whitespace-nowrap rounded-sm px-2.5 py-1 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                isActive
                  ? 'bg-accent-soft font-medium text-accent'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              {tag.name}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
