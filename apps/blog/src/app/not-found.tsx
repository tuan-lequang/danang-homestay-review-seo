import Link from 'next/link';
import {
  buildCategoryPath,
  DEFAULT_CATEGORIES,
  getCategoryNavLabel,
} from '@/lib/site-config';

export default function BlogNotFoundPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6 lg:px-8">
      <p className="text-[11px] font-medium tracking-[0.16em] text-accent uppercase">Lỗi 404</p>
      <h1 className="mt-3 font-serif text-3xl leading-tight font-normal tracking-[-0.02em] text-ink sm:text-4xl">
        Không tìm thấy trang bạn yêu cầu
      </h1>
      <p className="mx-auto mt-3.5 max-w-lg text-sm leading-relaxed text-ink-muted sm:text-base">
        Bài viết có thể đã chuyển sang đường dẫn mới hoặc không còn tồn tại. Bạn có thể quay về
        trang chủ hoặc khám phá 4 chuyên mục đánh giá homestay Đà Nẵng dưới đây.
      </p>

      <div className="mt-8">
        <Link
          href="/"
          className="inline-flex items-center rounded-sm bg-ink px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Về trang chủ
        </Link>
      </div>

      <nav aria-label="Chuyên mục đề xuất" className="mt-12 border-t border-border pt-8">
        <ul className="flex flex-wrap items-center justify-center gap-3">
          {DEFAULT_CATEGORIES.map((category) => (
            <li key={category.slug}>
              <Link
                href={buildCategoryPath(category.slug)}
                className="inline-flex rounded-sm border border-border bg-surface px-3.5 py-1.5 text-sm text-ink-muted transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {getCategoryNavLabel(category.slug, category.name)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
