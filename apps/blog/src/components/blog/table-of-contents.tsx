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
    <ol className="space-y-2 text-sm">
      {items.map((item) => (
        <li key={item.id} className={item.level === 3 ? 'pl-4' : undefined}>
          <a
            href={`#${item.id}`}
            className={`block leading-snug transition-colors hover:text-ocean focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean ${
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
      <details className="mb-8 rounded-xl border border-border bg-surface-muted/70 p-4 lg:hidden">
        <summary className="cursor-pointer list-none font-serif text-sm font-bold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean">
          <span className="flex items-center justify-between gap-2">
            <span>Mục lục bài viết ({items.length})</span>
            <span aria-hidden="true" className="text-xs font-normal text-ocean">
              Xem nhanh
            </span>
          </span>
        </summary>
        <nav aria-label="Mục lục bài viết" className="mt-3 border-t border-border pt-3">
          {listContent}
        </nav>
      </details>
    );
  }

  return (
    <aside className="hidden lg:block" aria-label="Mục lục bài viết">
      <div className="sticky top-24 rounded-xl border border-border bg-surface p-5">
        <p className="font-serif text-sm font-bold tracking-tight text-ink">Mục lục bài viết</p>
        <nav aria-label="Mục lục bài viết" className="mt-3.5 border-t border-border pt-3.5">
          {listContent}
        </nav>
      </div>
    </aside>
  );
}
