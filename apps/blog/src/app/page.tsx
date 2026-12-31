import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PostListSection } from '@/components/blog/post-list-section';
import { TagFilterBar } from '@/components/blog/tag-filter-bar';
import { PostCardGridSkeleton } from '@/components/ui/state-blocks';
import {
  getBlogTags,
  getPaginatedPublishedPosts,
  parsePageParam,
  parseSingleQueryParam,
} from '@/lib/blog-data';
import { buildHomeMetadata } from '@/lib/seo';
import { getSiteUrl, SITE_NAME, SITE_TAGLINE } from '@/lib/site-config';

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

  const showEditorialLead = page === 1 && !activeTagSlug;

  return (
    <PostListSection
      posts={paginated.posts}
      basePath="/"
      currentPage={paginated.page}
      hasPrevPage={paginated.hasPrevPage}
      hasNextPage={paginated.hasNextPage}
      showEditorialLead={showEditorialLead}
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

  const tags = await getBlogTags();

  const activeTag = activeTagSlug
    ? tags.find((item) => item.slug === activeTagSlug) ?? null
    : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <section className="pb-6">
        <p className="text-[11px] font-medium tracking-[0.16em] text-accent uppercase">
          Đà Nẵng · Đánh giá lưu trú độc lập
        </p>
        <h1 className="mt-2.5 max-w-3xl font-serif text-3xl leading-[1.15] font-normal tracking-[-0.02em] text-ink sm:text-4xl lg:text-[2.75rem]">
          {SITE_NAME}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
          {SITE_TAGLINE} — chọn lọc kỹ theo từng khu vực từ biển Mỹ Khê, phố Tây An Thượng đến bán
          đảo Sơn Trà và trung tâm Hải Châu.
        </p>
      </section>

      <TagFilterBar tags={tags} activeTagSlug={activeTagSlug} />

      <section aria-labelledby="latest-posts-heading" className="pt-10">
        {activeTagSlug || page > 1 ? (
          <div className="mb-8 flex flex-wrap items-baseline justify-between gap-3">
            <h2
              id="latest-posts-heading"
              className="font-serif text-2xl font-normal tracking-[-0.015em] text-ink"
            >
              {activeTag
                ? `Chủ đề: ${activeTag.name}`
                : activeTagSlug
                  ? `Chủ đề: ${activeTagSlug}`
                  : `Bài review mới nhất — Trang ${page}`}
            </h2>
            {activeTagSlug ? (
              <Link
                href="/"
                className="text-xs font-medium tracking-wide text-accent uppercase transition-colors hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Xóa bộ lọc
              </Link>
            ) : null}
          </div>
        ) : (
          <h2 id="latest-posts-heading" className="sr-only">
            Bài review homestay Đà Nẵng nổi bật và mới nhất
          </h2>
        )}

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
