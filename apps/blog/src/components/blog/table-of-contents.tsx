import type { TocItem } from '@/lib/html-sanitizer';

interface TableOfContentsProps {
  items: readonly TocItem[];
  variant: 'mobile' | 'desktop';
}

export function TableOfContents({ items, variant }: TableOfContentsProps) {
  if (items.length === 0) {
    return null;
  }

  const listContent = (
    <ol className="space-y-2.5 text-sm">
      {items.map((item) => (
        <li key={item.id} className={item.level === 3 ? 'pl-3.5' : undefined}>
          <a
            href={`#${item.id}`}
            className={`block leading-snug transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              item.level === 2 ? 'font-medium text-ink' : 'text-xs text-ink-muted'
            }`}
          >
            {item.text}
          </a>
        </li>
      ))}
    </ol>
  );

  if (variant === 'mobile') {
    return (
      <details className="mb-8 rounded-sm border border-border bg-surface-muted/70 px-4 py-3.5 lg:hidden">
        <summary className="cursor-pointer list-none text-sm font-medium text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
          <span className="flex items-center justify-between gap-2">
            <span>Mục lục bài viết ({items.length})</span>
            <span aria-hidden="true" className="text-xs font-normal text-accent">
              Mở rộng
            </span>
          </span>
        </summary>
        <nav aria-label="Mục lục bài viết" className="mt-3.5 border-t border-border pt-3.5">
          {listContent}
        </nav>
      </details>
    );
  }

  return (
    <aside className="hidden lg:block" aria-label="Mục lục bài viết">
      <div className="sticky top-24 border-l border-border pl-5">
        <p className="text-[11px] font-medium tracking-[0.14em] text-ink-muted uppercase">
          Mục lục
        </p>
        <nav aria-label="Mục lục bài viết" className="mt-4">
          {listContent}
        </nav>
      </div>
    </aside>
  );
}
