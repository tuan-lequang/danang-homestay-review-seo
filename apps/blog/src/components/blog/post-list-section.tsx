import type { PublishedPostListItem } from '@danang/db';
import { EmptyState } from '@/components/ui/state-blocks';
import { Pagination } from './pagination';
import { PostCard } from './post-card';

interface PostListSectionProps {
  posts: readonly PublishedPostListItem[];
  basePath: string;
  currentPage: number;
  hasPrevPage: boolean;
  hasNextPage: boolean;
  extraQuery?: Record<string, string | undefined>;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionHref?: string;
  emptyActionLabel?: string;
}

export function PostListSection({
  posts,
  basePath,
  currentPage,
  hasPrevPage,
  hasNextPage,
  extraQuery,
  emptyTitle = 'Chưa có bài viết nào trong mục này',
  emptyDescription = 'Các bài đánh giá homestay Đà Nẵng mới sẽ sớm được cập nhật. Bạn có thể quay lại trang chủ để khám phá các khu vực khác.',
  emptyActionHref = '/',
  emptyActionLabel = 'Xem tất cả bài viết',
}: PostListSectionProps) {
  if (posts.length === 0) {
    return (
      <EmptyState
        title={currentPage > 1 ? `Trang ${currentPage} chưa có bài viết` : emptyTitle}
        description={
          currentPage > 1
            ? 'Danh sách bài viết không kéo dài đến trang này. Hãy quay về trang đầu để xem các bài review mới nhất.'
            : emptyDescription
        }
        actionHref={currentPage > 1 ? basePath : emptyActionHref}
        actionLabel={currentPage > 1 ? 'Về trang đầu' : emptyActionLabel}
      />
    );
  }

  return (
    <div>
      <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post, index) => (
          <PostCard key={post.id} post={post} priority={currentPage === 1 && index < 2} />
        ))}
      </div>

      <Pagination
        basePath={basePath}
        currentPage={currentPage}
        hasPrevPage={hasPrevPage}
        hasNextPage={hasNextPage}
        extraQuery={extraQuery}
      />
    </div>
  );
}
