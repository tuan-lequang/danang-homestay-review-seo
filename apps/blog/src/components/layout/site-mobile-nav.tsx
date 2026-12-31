'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  buildCategoryPath,
  getCategoryNavLabel,
  type NavCategoryItem,
} from '@/lib/site-config';

interface SiteMobileNavProps {
  categories: readonly NavCategoryItem[];
}

export function SiteMobileNav({ categories }: SiteMobileNavProps) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="mobile-nav-drawer"
        aria-label={open ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
        className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-border bg-surface text-ink transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {open ? (
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            className="h-5 w-5"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            className="h-5 w-5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
            />
          </svg>
        )}
      </button>

      {open ? (
        <div
          id="mobile-nav-drawer"
          className="absolute inset-x-0 top-full z-40 border-b border-border bg-canvas px-4 py-3"
        >
          <nav aria-label="Điều hướng danh mục di động" className="mx-auto max-w-6xl">
            <ul className="divide-y divide-border/70">
              <li>
                <Link
                  href="/"
                  onClick={() => setOpen(false)}
                  className={`block py-3 text-sm font-medium transition-colors ${
                    pathname === '/'
                      ? 'text-accent'
                      : 'text-ink hover:text-accent'
                  }`}
                >
                  Trang chủ
                </Link>
              </li>
              {categories.map((category) => {
                const href = buildCategoryPath(category.slug);
                const isActive = pathname === href;
                return (
                  <li key={category.slug}>
                    <Link
                      href={href}
                      onClick={() => setOpen(false)}
                      className={`flex items-baseline justify-between gap-3 py-3 text-sm transition-colors ${
                        isActive
                          ? 'font-medium text-accent'
                          : 'font-medium text-ink hover:text-accent'
                      }`}
                    >
                      <span>{getCategoryNavLabel(category.slug, category.name)}</span>
                      <span className="truncate text-xs font-normal text-ink-muted">
                        {category.name}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      ) : null}
    </div>
  );
}
