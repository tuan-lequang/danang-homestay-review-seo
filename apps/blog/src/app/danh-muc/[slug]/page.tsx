import { Suspense } from 'react';
import { getDb } from '@danang/db';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { Breadcrumbs } from '@/components/blog/breadcrumbs';
import { PostListSection } from '@/components/blog/post-list-section';
import { JsonLd } from '@/components/seo/json-ld';
import { PostCardGridSkeleton } from '@/components/ui/state-blocks';
import {
  getBlogCategories,
  getPaginatedPublishedPosts,
  parsePageParam,
} from '@/lib/blog-data';
import { resolveSafeRedirectTarget } from '@/lib/redirects';
import { buildCategoryBreadcrumbJsonLd, buildCategoryMetadata } from '@/lib/seo';
import {
  buildCategoryPath,
  getCategoryNavLabel,
  getSiteUrl,
} from '@/lib/site-config';

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string | string[] }>;
}

export async function generateMetadata({
  params,
  searchParams,
}: CategoryPageProps): Promise<Metadata> {
  const [{ slug }, resolvedSearchParams] = await Promise.all([params, searchParams]);
  const page = parsePageParam(resolvedSearchParams.page);

  const categories = await getBlogCategories();
  const category = categories.find((item) => item.slug === slug);

  if (!category) {
    return {
      title: 'Chuyên mục không tồn tại',
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  return buildCategoryMetadata({
    category,
    siteUrl: getSiteUrl(),
    page,
  });
}

async function CategoryPostListLoader({
  categorySlug,
  categoryName,
  page,
}: {
  categorySlug: string;
  categoryName: string;
  page: number;
}) {
  const paginated = await getPaginatedPublishedPosts({
    categorySlug,
    page,
  });

  return (
    <PostListSection
      posts={paginated.posts}
      basePath={buildCategoryPath(categorySlug)}
      currentPage={paginated.page}
      hasPrevPage={paginated.hasPrevPage}
      hasNextPage={paginated.hasNextPage}
      emptyTitle={`Chuyên mục "${categoryName}" chưa có bài viết`}
      emptyDescription="Nội dung review cho chuyên mục này đang được biên tập. Bạn có thể tham khảo thêm các bài viết mới nhất trên trang chủ."
    />
  );
}

export default async function CategoryPage({
  params,
  searchParams,
}: CategoryPageProps) {
  const [{ slug }, resolvedSearchParams] = await Promise.all([params, searchParams]);
  const page = parsePageParam(resolvedSearchParams.page);

  const categories = await getBlogCategories();
  const category = categories.find((item) => item.slug === slug);

  if (!category) {
    const redirectMatch = await resolveSafeRedirectTarget(getDb(), buildCategoryPath(slug));
    if (redirectMatch) {
      if (redirectMatch.statusCode === 302 || redirectMatch.statusCode === 307) {
        redirect(redirectMatch.toPath);
      }
      permanentRedirect(redirectMatch.toPath);
    }
    notFound();
  }

  const siteUrl = getSiteUrl();
  const breadcrumbJsonLd = buildCategoryBreadcrumbJsonLd(category, siteUrl);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <JsonLd data={breadcrumbJsonLd} />

      <Breadcrumbs
        items={[
          { label: 'Trang chủ', href: '/' },
          { label: category.name },
        ]}
      />

      <header className="border-b border-border pb-8">
        <p className="text-[11px] font-medium tracking-[0.16em] text-accent uppercase">
          Chuyên mục
        </p>
        <h1 className="mt-2.5 font-serif text-3xl leading-[1.15] font-normal tracking-[-0.02em] text-ink sm:text-4xl">
          {category.name}
        </h1>
        {category.description ? (
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
            {category.description}
          </p>
        ) : null}

        <nav
          aria-label="Chuyển nhanh chuyên mục"
          className="no-scrollbar mt-6 flex flex-nowrap items-center gap-5 overflow-x-auto border-t border-border/70 pt-4"
        >
          {categories.map((item) => {
            const isActive = item.slug === category.slug;
            return (
              <Link
                key={item.slug}
                href={buildCategoryPath(item.slug)}
                aria-current={isActive ? 'page' : undefined}
                className={`shrink-0 whitespace-nowrap text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  isActive
                    ? 'font-medium text-accent underline decoration-accent underline-offset-4'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {getCategoryNavLabel(item.slug, item.name)}
              </Link>
            );
          })}
        </nav>
      </header>

      <section aria-label={`Danh sách bài viết ${category.name}`} className="pt-10">
        <Suspense
          key={`${category.slug}-${page}`}
          fallback={<PostCardGridSkeleton count={6} />}
        >
          <CategoryPostListLoader
            categorySlug={category.slug}
            categoryName={category.name}
            page={page}
          />
        </Suspense>
      </section>
    </div>
  );
}
