import Link from 'next/link';
import {
  buildCategoryPath,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_WORDMARK,
  type NavCategoryItem,
} from '@/lib/site-config';

interface SiteFooterProps {
  categories: readonly NavCategoryItem[];
}

export function SiteFooter({ categories }: SiteFooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-24 border-t border-border bg-surface-muted">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-6">
            <Link
              href="/"
              className="inline-block font-serif text-xl font-medium tracking-[-0.015em] text-ink transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {SITE_WORDMARK}
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
              {SITE_DESCRIPTION}
            </p>
          </div>

          <div className="md:col-span-6 md:pl-8">
            <p className="text-[11px] font-medium tracking-[0.14em] text-ink-muted uppercase">
              Chuyên mục
            </p>
            <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {categories.map((category) => (
                <li key={category.slug}>
                  <Link
                    href={buildCategoryPath(category.slug)}
                    className="inline-block text-sm text-ink transition-colors hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-border pt-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {SITE_NAME}. Đánh giá độc lập cho trải nghiệm lưu trú tại Đà Nẵng.</p>
          <p>Mức giá tham khảo có thể thay đổi theo mùa du lịch.</p>
        </div>
      </div>
    </footer>
  );
}
