import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PostListSection } from '@/components/blog/post-list-section';
import { TagFilterBar } from '@/components/blog/tag-filter-bar';
import { PostCardGridSkeleton } from '@/components/ui/state-blocks';
import {
  getBlogCategories,
  getBlogTags,
  getPaginatedPublishedPosts,
  parsePageParam,
  parseSingleQueryParam,
} from '@/lib/blog-data';
import { buildHomeMetadata } from '@/lib/seo';
import {
  buildCategoryPath,
  getSiteUrl,
  SITE_NAME,
  SITE_TAGLINE,
} from '@/lib/site-config';

interface HomePageProps {
  searchParams: Promise<{
    page?: string | string[];
    tag?: string | string[];
  }>;
}

export async function generateMetadata({ searchParams }: HomePageProps): Promise<Metadata> {
  const resolvedSearchParams = await searchParams;
  const page = parsePageParam(resolvedSearchParams.page);
  const tagSlug = parseSingleQueryParam(resolvedSearchParams.tag);

  let activeTagName: string | null = null;
  if (tagSlug) {
    try {
      const tags = await getBlogTags();
      const matched = tags.find((item) => item.slug === tagSlug);
      activeTagName = matched ? matched.name : tagSlug;
    } catch {
      activeTagName = tagSlug;
    }
  }

  return buildHomeMetadata({
    siteUrl: getSiteUrl(),
    page,
    activeTagName,
  });
}

async function HomePostListLoader({
  activeTagSlug,
  page,
}: {
  activeTagSlug?: string;
  page: number;
}) {
  const paginated = await getPaginatedPublishedPosts({
    tagSlug: activeTagSlug,
    page,
  });

  return (
    <PostListSection
      posts={paginated.posts}
      basePath="/"
      currentPage={paginated.page}
      hasPrevPage={paginated.hasPrevPage}
      hasNextPage={paginated.hasNextPage}
      extraQuery={activeTagSlug ? { tag: activeTagSlug } : undefined}
      emptyTitle={
        activeTagSlug
          ? 'Chưa có bài viết nào gắn chủ đề này'
          : 'Chưa có bài review nào được xuất bản'
      }
      emptyDescription={
        activeTagSlug
          ? 'Hãy thử chọn một chủ đề khác hoặc quay lại danh sách toàn bộ bài đánh giá homestay Đà Nẵng.'
          : 'Hệ thống đang cập nhật các bài review homestay Đà Nẵng mới nhất. Vui lòng quay lại sau.'
      }
    />
  );
}

export default async function BlogHomePage({ searchParams }: HomePageProps) {
  const resolvedSearchParams = await searchParams;
  const page = parsePageParam(resolvedSearchParams.page);
  const activeTagSlug = parseSingleQueryParam(resolvedSearchParams.tag);

  const [categories, tags] = await Promise.all([getBlogCategories(), getBlogTags()]);

  const activeTag = activeTagSlug
    ? tags.find((item) => item.slug === activeTagSlug) ?? null
    : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
      <section className="border-b border-border pb-8">
        <p className="text-xs font-semibold tracking-widest text-ocean uppercase">
          Tạp chí lưu trú Đà Nẵng
        </p>
        <h1 className="mt-2.5 max-w-3xl font-serif text-3xl leading-tight font-bold tracking-tight text-ink sm:text-4xl">
          {SITE_NAME}
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-ink-muted">
          {SITE_TAGLINE} — tổng hợp đánh giá chân thực quanh Mỹ Khê, An Thượng, Sơn Trà và trung
          tâm Hải Châu giúp bạn chọn đúng chỗ ở ưng ý.
        </p>

        <nav
          aria-label="Khám phá theo 4 chuyên mục chính"
          className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          {categories.map((category) => (
            <Link
              key={category.slug}
              href={buildCategoryPath(category.slug)}
              className="group rounded-xl border border-border bg-surface p-4 transition-colors hover:border-ocean focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
            >
              <span className="block font-serif text-base font-bold text-ink transition-colors group-hover:text-ocean">
                {category.name}
              </span>
              {category.description ? (
                <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-ink-muted">
                  {category.description}
                </span>
              ) : null}
            </Link>
          ))}
        </nav>

        <TagFilterBar tags={tags} activeTagSlug={activeTagSlug} />
      </section>

      <section aria-labelledby="latest-posts-heading" className="pt-9">
        <div className="mb-7 flex flex-wrap items-baseline justify-between gap-3">
          <h2
            id="latest-posts-heading"
            className="font-serif text-2xl font-bold tracking-tight text-ink"
          >
            {activeTag
              ? `Bài review chủ đề #${activeTag.name}`
              : activeTagSlug
                ? `Bài review chủ đề #${activeTagSlug}`
                : 'Bài review mới nhất'}
          </h2>
          {activeTagSlug ? (
            <Link
              href="/"
              className="text-sm font-medium text-ocean transition-colors hover:text-ocean-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
            >
              Xóa bộ lọc chủ đề
            </Link>
          ) : null}
        </div>

        <Suspense
          key={`${activeTagSlug ?? 'all'}-${page}`}
          fallback={<PostCardGridSkeleton count={6} />}
        >
          <HomePostListLoader activeTagSlug={activeTagSlug} page={page} />
        </Suspense>
      </section>
    </div>
  );
}
