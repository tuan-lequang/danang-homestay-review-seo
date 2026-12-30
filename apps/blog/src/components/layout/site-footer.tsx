import Link from 'next/link';
import {
  buildCategoryPath,
  SITE_DESCRIPTION,
  SITE_NAME,
  type NavCategoryItem,
} from '@/lib/site-config';

interface SiteFooterProps {
  categories: readonly NavCategoryItem[];
}

export function SiteFooter({ categories }: SiteFooterProps) {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-20 border-t border-border bg-surface-muted">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-6">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 font-serif text-lg font-bold text-ink transition-colors hover:text-ocean focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
            >
              <span
                aria-hidden="true"
                className="flex h-7 w-7 items-center justify-center rounded-md bg-ocean font-serif text-xs font-bold text-white"
              >
                ĐN
              </span>
              {SITE_NAME}
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
              {SITE_DESCRIPTION}
            </p>
          </div>

          <div className="md:col-span-6 md:pl-8">
            <p className="text-xs font-semibold tracking-wider text-ink uppercase">
              Chuyên mục nổi bật
            </p>
            <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {categories.map((category) => (
                <li key={category.slug}>
                  <Link
                    href={buildCategoryPath(category.slug)}
                    className="inline-block text-sm text-ink-muted transition-colors hover:text-ocean focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-border pt-6 text-xs text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {SITE_NAME}. Đánh giá độc lập vì trải nghiệm du lịch Đà Nẵng.</p>
          <p>Thông tin giá phòng có thể thay đổi theo mùa du lịch.</p>
        </div>
      </div>
    </footer>
  );
}
