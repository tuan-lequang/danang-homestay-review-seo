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
          className="font-serif text-2xl font-bold tracking-tight text-ink"
        >
          Bài viết liên quan
        </h2>
        <Link
          href="/"
          className="text-sm font-medium text-ocean transition-colors hover:text-ocean-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
        >
          Xem tất cả →
        </Link>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
        {posts.slice(0, 3).map((post) => {
          const href = buildPostPath(post.slug);
          const coverUrl = post.coverImageUrl?.trim() || null;
          const formattedDate = formatDateVi(post.publishedAt);

          return (
            <article
              key={post.id}
              className="group flex flex-col overflow-hidden rounded-xl border border-border bg-surface transition-colors hover:border-ocean/40"
            >
              <Link
                href={href}
                className="relative block aspect-[16/10] w-full overflow-hidden bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
              >
                {coverUrl ? (
                  <Image
                    src={coverUrl}
                    alt={post.coverImageAlt?.trim() || post.title}
                    fill
                    unoptimized={!isOptimizableImageUrl(coverUrl)}
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-surface-muted px-4 text-center font-serif text-xs text-ink-muted">
                    Review Homestay Đà Nẵng
                  </div>
                )}
              </Link>

              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                  <span className="truncate font-medium text-ocean">
                    {post.categoryName ?? 'Đà Nẵng'}
                  </span>
                  {formattedDate && post.publishedAt ? (
                    <time dateTime={post.publishedAt.toISOString()} className="shrink-0">
                      {formattedDate}
                    </time>
                  ) : null}
                </div>

                <h3 className="mt-2 font-serif text-base leading-snug font-bold text-ink">
                  <Link
                    href={href}
                    className="line-clamp-2 transition-colors group-hover:text-ocean focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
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
