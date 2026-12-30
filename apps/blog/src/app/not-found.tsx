import Link from 'next/link';
import { buildCategoryPath, DEFAULT_CATEGORIES } from '@/lib/site-config';

export default function BlogNotFoundPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6 lg:px-8">
      <p className="text-xs font-semibold tracking-widest text-terracotta uppercase">Lỗi 404</p>
      <h1 className="mt-3 font-serif text-3xl font-bold tracking-tight text-ink sm:text-4xl">
        Không tìm thấy trang bạn yêu cầu
      </h1>
      <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-ink-muted sm:text-base">
        Bài viết có thể đã được chuyển sang đường dẫn mới hoặc không còn tồn tại. Bạn có thể quay về
        trang chủ hoặc khám phá 4 chuyên mục review homestay Đà Nẵng bên dưới.
      </p>

      <div className="mt-8">
        <Link
          href="/"
          className="inline-flex items-center rounded-lg bg-ocean px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-ocean-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
        >
          Về trang chủ
        </Link>
      </div>

      <nav aria-label="Chuyên mục đề xuất" className="mt-10 border-t border-border pt-8">
        <ul className="flex flex-wrap items-center justify-center gap-2.5">
          {DEFAULT_CATEGORIES.map((category) => (
            <li key={category.slug}>
              <Link
                href={buildCategoryPath(category.slug)}
                className="inline-flex rounded-full border border-border bg-surface px-4 py-1.5 text-sm font-medium text-ink-muted transition-colors hover:border-ocean hover:text-ocean focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
              >
                {category.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
