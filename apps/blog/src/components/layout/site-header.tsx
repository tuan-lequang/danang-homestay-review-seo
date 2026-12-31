import Link from 'next/link';
import {
  SITE_NAME,
  SITE_WORDMARK,
  type NavCategoryItem,
} from '@/lib/site-config';
import { SiteDesktopNav } from './site-desktop-nav';
import { SiteMobileNav } from './site-mobile-nav';

interface SiteHeaderProps {
  categories: readonly NavCategoryItem[];
}

export function SiteHeader({ categories }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-canvas/95 backdrop-blur-sm">
      <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          aria-label={`${SITE_NAME} — Trang chủ`}
          className="shrink-0 whitespace-nowrap font-serif text-[1.35rem] font-medium tracking-[-0.02em] text-ink transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent sm:text-2xl"
        >
          {SITE_WORDMARK}
        </Link>

        <SiteDesktopNav categories={categories} />
        <SiteMobileNav categories={categories} />
      </div>
    </header>
  );
}
