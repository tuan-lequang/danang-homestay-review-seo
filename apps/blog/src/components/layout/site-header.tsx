import Link from 'next/link';
import { buildCategoryPath, SITE_NAME, type NavCategoryItem } from '@/lib/site-config';
import { SiteMobileNav } from './site-mobile-nav';

interface SiteHeaderProps {
  categories: readonly NavCategoryItem[];
}

export function SiteHeader({ categories }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-sm">
      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-[72px] lg:px-8">
        <Link
          href="/"
          className="group flex min-w-0 items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ocean"
        >
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ocean font-serif text-base font-bold text-white transition-colors group-hover:bg-ocean-hover"
          >
            ĐN
          </span>
          <span className="flex min-w-0 flex-col">
            <span className="truncate font-serif text-lg font-bold tracking-tight text-ink transition-colors group-hover:text-ocean">
              {SITE_NAME}
            </span>
            <span className="hidden text-xs text-ink-muted sm:block">
              Tạp chí trải nghiệm lưu trú biển Đà Nẵng
            </span>
          </span>
        </Link>

        <nav aria-label="Danh mục chính" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {categories.map((category) => (
              <li key={category.slug}>
                <Link
                  href={buildCategoryPath(category.slug)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-surface-muted hover:text-ocean focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
                >
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <SiteMobileNav categories={categories} />
      </div>
    </header>
  );
}
