import Image from 'next/image';
import Link from 'next/link';
import type { PublishedPostListItem } from '@danang/db';
import { buildPostPath } from '@danang/shared';
import { formatDateVi } from '@/lib/format';
import { buildCategoryPath, isOptimizableImageUrl } from '@/lib/site-config';

interface PostCardProps {
  post: PublishedPostListItem;
  priority?: boolean;
  variant?: 'grid' | 'lead';
}

export function PostCard({ post, priority = false, variant = 'grid' }: PostCardProps) {
  const postHref = buildPostPath(post.slug);
  const displayDate = post.publishedAt ?? post.updatedAt;
  const formattedDate = formatDateVi(displayDate);
  const coverUrl = post.coverImageUrl?.trim() || null;

  if (variant === 'lead') {
    return (
      <article className="group grid grid-cols-1 items-center gap-7 lg:grid-cols-12 lg:gap-10">
        <Link
          href={postHref}
          className="relative block aspect-[16/10] w-full overflow-hidden rounded-sm border border-border/80 bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:col-span-7"
        >
          {coverUrl ? (
            <Image
              src={coverUrl}
              alt={post.coverImageAlt?.trim() || post.title}
              fill
              priority={priority}
              unoptimized={!isOptimizableImageUrl(coverUrl)}
              sizes="(max-width: 1024px) 100vw, 58vw"
              className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-surface-muted px-6 text-center font-serif text-base text-ink-muted">
              Đà Nẵng Homestay
            </div>
          )}
        </Link>

        <div className="flex flex-col lg:col-span-5">
          <div className="flex items-center gap-3">
            {post.category ? (
              <Link
                href={buildCategoryPath(post.category.slug)}
                className="text-xs font-medium tracking-[0.12em] text-accent uppercase transition-colors hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {post.category.name}
              </Link>
            ) : (
              <span className="text-xs font-medium tracking-[0.12em] text-accent uppercase">
                Đà Nẵng
              </span>
            )}
          </div>

          <h2 className="mt-3 font-serif text-2xl leading-[1.2] font-normal tracking-[-0.015em] text-ink sm:text-3xl lg:text-[2.1rem]">
            <Link
              href={postHref}
              className="transition-colors group-hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              {post.title}
            </Link>
          </h2>

          {post.excerpt ? (
            <p className="mt-4 line-clamp-3 text-sm leading-relaxed text-ink-muted sm:text-[0.95rem]">
              {post.excerpt}
            </p>
          ) : null}

          <div className="mt-5 flex flex-wrap items-center gap-x-2.5 gap-y-1 border-t border-border pt-4 text-xs text-ink-muted">
            <span className="font-medium text-ink">{post.author.name}</span>
            {formattedDate ? (
              <>
                <span aria-hidden="true">·</span>
                <time dateTime={displayDate.toISOString()}>{formattedDate}</time>
              </>
            ) : null}
          </div>

          <div className="mt-5">
            <Link
              href={postHref}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-accent transition-colors hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span>Đọc bài review</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex h-full flex-col">
      <Link
        href={postHref}
        className="relative block aspect-[16/10] w-full overflow-hidden rounded-sm border border-border/80 bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {coverUrl ? (
          <Image
            src={coverUrl}
            alt={post.coverImageAlt?.trim() || post.title}
            fill
            priority={priority}
            unoptimized={!isOptimizableImageUrl(coverUrl)}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-surface-muted px-6 text-center font-serif text-sm text-ink-muted">
            Đà Nẵng Homestay
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col pt-4">
        {post.category ? (
          <Link
            href={buildCategoryPath(post.category.slug)}
            className="w-fit text-[11px] font-medium tracking-[0.12em] text-accent uppercase transition-colors hover:text-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {post.category.name}
          </Link>
        ) : (
          <span className="text-[11px] font-medium tracking-[0.12em] text-accent uppercase">
            Đà Nẵng
          </span>
        )}

        <h2 className="mt-1.5 font-serif text-[1.25rem] leading-[1.3] font-normal tracking-[-0.01em] text-ink">
          <Link
            href={postHref}
            className="line-clamp-2 transition-colors group-hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {post.title}
          </Link>
        </h2>

        {post.excerpt ? (
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-muted">
            {post.excerpt}
          </p>
        ) : null}

        <div className="mt-auto pt-4">
          <div className="flex items-center gap-2 border-t border-border/70 pt-3 text-xs text-ink-muted">
            <span className="truncate font-medium text-ink">{post.author.name}</span>
            {formattedDate ? (
              <>
                <span aria-hidden="true">·</span>
                <time dateTime={displayDate.toISOString()} className="shrink-0">
                  {formattedDate}
                </time>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </article>
  );
}
