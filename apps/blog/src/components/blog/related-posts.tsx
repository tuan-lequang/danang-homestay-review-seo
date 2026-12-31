import Image from 'next/image';
import Link from 'next/link';
import type { RelatedPostSummary } from '@danang/db';
import { buildPostPath } from '@danang/shared';
import { formatDateVi } from '@/lib/format';
import { isOptimizableImageUrl } from '@/lib/site-config';

interface RelatedPostsProps {
  posts: readonly RelatedPostSummary[];
}

export function RelatedPosts({ posts }: RelatedPostsProps) {
  if (posts.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="related-posts-heading"
      className="mt-16 border-t border-border pt-12"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2
          id="related-posts-heading"
          className="font-serif text-2xl font-normal tracking-[-0.015em] text-ink"
        >
          Bài viết liên quan
        </h2>
        <Link
          href="/"
          className="text-sm font-medium text-accent transition-colors hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          Xem tất cả →
        </Link>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-x-7 gap-y-10 md:grid-cols-3">
        {posts.slice(0, 3).map((post) => {
          const href = buildPostPath(post.slug);
          const coverUrl = post.coverImageUrl?.trim() || null;
          const formattedDate = formatDateVi(post.publishedAt);

          return (
            <article key={post.id} className="group flex flex-col">
              <Link
                href={href}
                className="relative block aspect-[16/10] w-full overflow-hidden rounded-sm border border-border/80 bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {coverUrl ? (
                  <Image
                    src={coverUrl}
                    alt={post.coverImageAlt?.trim() || post.title}
                    fill
                    unoptimized={!isOptimizableImageUrl(coverUrl)}
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-surface-muted px-4 text-center font-serif text-xs text-ink-muted">
                    Đà Nẵng Homestay
                  </div>
                )}
              </Link>

              <div className="flex flex-1 flex-col pt-3.5">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="truncate font-medium tracking-[0.12em] text-accent uppercase">
                    {post.categoryName ?? 'Đà Nẵng'}
                  </span>
                  {formattedDate && post.publishedAt ? (
                    <time
                      dateTime={post.publishedAt.toISOString()}
                      className="shrink-0 text-ink-muted"
                    >
                      {formattedDate}
                    </time>
                  ) : null}
                </div>

                <h3 className="mt-1.5 font-serif text-[1.125rem] leading-snug font-normal text-ink">
                  <Link
                    href={href}
                    className="line-clamp-2 transition-colors group-hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    {post.title}
                  </Link>
                </h3>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
