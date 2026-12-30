import Image from 'next/image';
import Link from 'next/link';
import type { PublishedPostListItem } from '@danang/db';
import { buildPostPath } from '@danang/shared';
import { formatDateVi } from '@/lib/format';
import { buildCategoryPath, isOptimizableImageUrl } from '@/lib/site-config';

interface PostCardProps {
  post: PublishedPostListItem;
  priority?: boolean;
}

export function PostCard({ post, priority = false }: PostCardProps) {
  const postHref = buildPostPath(post.slug);
  const displayDate = post.publishedAt ?? post.updatedAt;
  const formattedDate = formatDateVi(displayDate);
  const coverUrl = post.coverImageUrl?.trim() || null;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface transition-colors hover:border-ocean/40">
      <Link
        href={postHref}
        className="relative block aspect-[16/10] w-full overflow-hidden bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
      >
        {coverUrl ? (
          <Image
            src={coverUrl}
            alt={post.coverImageAlt?.trim() || post.title}
            fill
            priority={priority}
            unoptimized={!isOptimizableImageUrl(coverUrl)}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-surface-muted px-6 text-center font-serif text-sm text-ink-muted">
            Review Homestay Đà Nẵng
          </div>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-3 text-xs">
          {post.category ? (
            <Link
              href={buildCategoryPath(post.category.slug)}
              className="inline-flex items-center rounded-full bg-ocean-soft px-2.5 py-0.5 font-medium text-ocean transition-colors hover:bg-ocean hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
            >
              {post.category.name}
            </Link>
          ) : (
            <span className="inline-flex items-center rounded-full bg-surface-muted px-2.5 py-0.5 font-medium text-ink-muted">
              Đà Nẵng
            </span>
          )}

          {formattedDate ? (
            <time dateTime={displayDate.toISOString()} className="shrink-0 text-ink-muted">
              {formattedDate}
            </time>
          ) : null}
        </div>

        <h2 className="mt-3 font-serif text-lg leading-snug font-bold text-ink">
          <Link
            href={postHref}
            className="line-clamp-2 transition-colors group-hover:text-ocean focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ocean"
          >
            {post.title}
          </Link>
        </h2>

        {post.excerpt ? (
          <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-ink-muted">
            {post.excerpt}
          </p>
        ) : null}
      </div>
    </article>
  );
}
