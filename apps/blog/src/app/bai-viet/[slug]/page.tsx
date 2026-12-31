import { Suspense } from 'react';
import { getDb } from '@danang/db';
import { buildPostPath } from '@danang/shared';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound, permanentRedirect, redirect } from 'next/navigation';
import { Breadcrumbs, type BreadcrumbItem } from '@/components/blog/breadcrumbs';
import { EditorialDisclosure } from '@/components/blog/editorial-disclosure';
import { RelatedPosts } from '@/components/blog/related-posts';
import { TableOfContents } from '@/components/blog/table-of-contents';
import { JsonLd } from '@/components/seo/json-ld';
import { PostCardGridSkeleton } from '@/components/ui/state-blocks';
import { getCachedPublishedPostBySlug, getPostRelatedItems } from '@/lib/blog-data';
import { estimateReadingTimeMinutes, formatDateVi } from '@/lib/format';
import { sanitizeArticleHtml } from '@/lib/html-sanitizer';
import { resolveSafeRedirectTarget } from '@/lib/redirects';
import {
  buildArticleJsonLd,
  buildPostBreadcrumbJsonLd,
  buildPostMetadata,
} from '@/lib/seo';
import {
  buildCategoryPath,
  getSiteUrl,
  isOptimizableImageUrl,
} from '@/lib/site-config';

export const revalidate = 3600;

interface ArticlePageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getCachedPublishedPostBySlug(slug);

  if (!post) {
    return {
      title: 'Không tìm thấy bài viết',
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  return buildPostMetadata({
    post,
    siteUrl: getSiteUrl(),
  });
}

async function RelatedPostsLoader({ postId }: { postId: string }) {
  const relatedPosts = await getPostRelatedItems(postId);
  return <RelatedPosts posts={relatedPosts} />;
}

export default async function ArticleDetailPage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const post = await getCachedPublishedPostBySlug(slug);

  if (!post) {
    const redirectMatch = await resolveSafeRedirectTarget(getDb(), buildPostPath(slug));
    if (redirectMatch) {
      if (redirectMatch.statusCode === 302 || redirectMatch.statusCode === 307) {
        redirect(redirectMatch.toPath);
      }
      permanentRedirect(redirectMatch.toPath);
    }
    notFound();
  }

  const sanitized = sanitizeArticleHtml(post.content);

  const siteUrl = getSiteUrl();
  const articleJsonLd = buildArticleJsonLd(post, siteUrl);
  const breadcrumbJsonLd = buildPostBreadcrumbJsonLd(post, siteUrl);

  const publishedDate = post.publishedAt ?? post.updatedAt;
  const formattedPublishedDate = formatDateVi(publishedDate);
  const formattedUpdatedDate = formatDateVi(post.updatedAt);
  const showUpdatedDate =
    Boolean(formattedUpdatedDate) && formattedUpdatedDate !== formattedPublishedDate;
  const readingMinutes = estimateReadingTimeMinutes(sanitized.html);
  const coverUrl = post.coverImageUrl?.trim() || null;
  const coverAlt = post.coverImageAlt?.trim() || post.title;

  const breadcrumbItems: BreadcrumbItem[] = [{ label: 'Trang chủ', href: '/' }];
  if (post.category) {
    breadcrumbItems.push({
      label: post.category.name,
      href: buildCategoryPath(post.category.slug),
    });
  }
  breadcrumbItems.push({ label: post.title });

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <JsonLd data={articleJsonLd} />
      <JsonLd data={breadcrumbJsonLd} />

      <Breadcrumbs items={breadcrumbItems} />

      <article>
        <header className="max-w-[68ch]">
          {post.category ? (
            <Link
              href={buildCategoryPath(post.category.slug)}
              className="inline-block text-xs font-medium tracking-[0.14em] text-accent uppercase transition-colors hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {post.category.name}
            </Link>
          ) : null}

          <h1 className="mt-3 font-serif text-3xl leading-[1.18] font-normal tracking-[-0.02em] text-ink sm:text-4xl lg:text-[2.65rem]">
            {post.title}
          </h1>

          {post.excerpt ? (
            <p className="mt-4 text-base leading-relaxed text-ink-muted sm:text-[1.0625rem]">
              {post.excerpt}
            </p>
          ) : null}

          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-y border-border py-3.5 text-xs text-ink-muted sm:text-sm">
            <span>
              Tác giả: <span className="font-medium text-ink">{post.author.name}</span>
            </span>
            {formattedPublishedDate ? (
              <>
                <span aria-hidden="true" className="text-border">
                  |
                </span>
                <span>
                  Đăng ngày{' '}
                  <time dateTime={publishedDate.toISOString()} className="text-ink">
                    {formattedPublishedDate}
                  </time>
                </span>
              </>
            ) : null}
            {showUpdatedDate ? (
              <>
                <span aria-hidden="true" className="text-border">
                  |
                </span>
                <span>
                  Cập nhật{' '}
                  <time dateTime={post.updatedAt.toISOString()} className="text-ink">
                    {formattedUpdatedDate}
                  </time>
                </span>
              </>
            ) : null}
            <span aria-hidden="true" className="text-border">
              |
            </span>
            <span>{readingMinutes} phút đọc</span>
          </div>
        </header>

        {coverUrl ? (
          <figure className="mt-8 max-w-4xl">
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-sm border border-border bg-surface-muted">
              <Image
                src={coverUrl}
                alt={coverAlt}
                fill
                priority
                unoptimized={!isOptimizableImageUrl(coverUrl)}
                sizes="(max-width: 1024px) 100vw, 896px"
                className="object-cover"
              />
            </div>
            {post.coverImageAlt ? (
              <figcaption className="mt-2.5 font-serif text-xs text-ink-muted italic">
                {post.coverImageAlt}
              </figcaption>
            ) : null}
          </figure>
        ) : null}

        <div
          className={`mt-10 ${
            sanitized.toc.length > 0
              ? 'grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,68ch)_240px] lg:gap-14'
              : 'max-w-[68ch]'
          }`}
        >
          <div className="min-w-0">
            <TableOfContents items={sanitized.toc} variant="mobile" />

            <div
              className="article-prose"
              dangerouslySetInnerHTML={{ __html: sanitized.html }}
            />

            {post.tags.length > 0 ? (
              <footer className="mt-10 border-t border-border pt-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-medium tracking-[0.12em] text-ink-muted uppercase">
                    Thẻ bài viết:
                  </span>
                  {post.tags.map((tag) => (
                    <Link
                      key={tag.id}
                      href={`/?tag=${encodeURIComponent(tag.slug)}`}
                      className="rounded-sm border border-border bg-surface px-2.5 py-1 text-xs text-ink-muted transition-colors hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      #{tag.name}
                    </Link>
                  ))}
                </div>
              </footer>
            ) : null}

            <EditorialDisclosure />
          </div>

          <TableOfContents items={sanitized.toc} variant="desktop" />
        </div>
      </article>

      <Suspense
        fallback={
          <div className="mt-16 border-t border-border pt-12">
            <PostCardGridSkeleton count={3} />
          </div>
        }
      >
        <RelatedPostsLoader postId={post.id} />
      </Suspense>
    </div>
  );
}
