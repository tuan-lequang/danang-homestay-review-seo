'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  buildCategoryPath,
  getCategoryNavLabel,
  type NavCategoryItem,
} from '@/lib/site-config';

interface SiteDesktopNavProps {
  categories: readonly NavCategoryItem[];
}

export function SiteDesktopNav({ categories }: SiteDesktopNavProps) {
  const pathname = usePathname();

  return (
    <nav aria-label="Danh mục chính" className="hidden md:block">
      <ul className="flex items-center gap-6 lg:gap-8">
        {categories.map((category) => {
          const href = buildCategoryPath(category.slug);
          const isActive = pathname === href;
          const shortLabel = getCategoryNavLabel(category.slug, category.name);

          return (
            <li key={category.slug} className="shrink-0">
              <Link
                href={href}
                aria-current={isActive ? 'page' : undefined}
                className={`relative inline-flex h-16 items-center whitespace-nowrap text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  isActive
                    ? 'text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-accent'
                    : 'text-ink-muted hover:text-accent'
                }`}
              >
                {shortLabel}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
