'use client';

import { buildCanonicalPostUrl, type PostStatus, type UserRole } from '@danang/shared';
import {
  AlertCircle,
  AlertTriangle,
  Archive,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FilePlus2,
  FileText,
  Pencil,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { CopyLinkButton } from '@/components/ui/CopyLinkButton';
import { PostStatusBadge } from '@/components/ui/StatusBadge';
import type { RevalidationResult } from '@/lib/revalidate';
import type { CmsPostListItem, CmsPostListResult } from '@/lib/services/posts';
import type { CategoryWithCount } from '@/lib/services/taxonomies';

interface PostsTableClientProps {
  initialData: CmsPostListResult;
  categories: CategoryWithCount[];
  blogUrl: string;
  userRole: UserRole;
}

const STATUS_TABS: ReadonlyArray<{
  value: '' | PostStatus;
  label: string;
  countKey: keyof CmsPostListResult['counts'];
}> = [
  { value: '', label: 'Tất cả', countKey: 'all' },
  { value: 'PUBLISHED', label: 'Đã xuất bản', countKey: 'published' },
  { value: 'DRAFT', label: 'Bản nháp', countKey: 'draft' },
  { value: 'ARCHIVED', label: 'Lưu trữ', countKey: 'archived' },
];

function formatShortDate(iso: string | null): string {
  if (!iso) return '—';
  try {
    const date = new Date(iso);
    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const yyyy = date.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  } catch {
    return '—';
  }
}

export function PostsTableClient({
  initialData,
  categories,
  blogUrl,
  userRole,
}: PostsTableClientProps) {
  const [data, setData] = useState<CmsPostListResult>(initialData);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'' | PostStatus>('');
  const [categoryId, setCategoryId] = useState('');
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'warning'; text: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CmsPostListItem | null>(null);
  const didMountRef = useRef(false);

  const fetchPosts = useCallback(
    async (params: { q: string; status: string; categoryId: string; page: number }) => {
      setLoading(true);
      setError(null);
      try {
        const searchParams = new URLSearchParams({
          page: String(params.page),
          pageSize: '20',
        });
        if (params.q.trim()) searchParams.set('q', params.q.trim());
        if (params.status) searchParams.set('status', params.status);
        if (params.categoryId) searchParams.set('categoryId', params.categoryId);

        const res = await fetch(`/api/posts?${searchParams.toString()}`);
        const payload = (await res.json()) as CmsPostListResult & { error?: string };
        if (!res.ok) {
          throw new Error(payload.error || 'Không thể tải danh sách bài viết.');
        }
        setData(payload);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Không thể tải danh sách bài viết.');
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  // Debounced refresh when filters or page change (skipping initial SSR render)
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    const timer = setTimeout(() => {
      void fetchPosts({ q, status, categoryId, page });
    }, 250);
    return () => clearTimeout(timer);
  }, [q, status, categoryId, page, fetchPosts]);

  async function handleQuickStatusChange(post: CmsPostListItem, nextStatus: PostStatus) {
    setBusyId(post.id);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(`/api/posts/${post.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus, quickStatusOnly: true }),
      });
      const payload = (await res.json()) as {
        error?: string;
        revalidation?: RevalidationResult;
      };
      if (!res.ok) {
        setError(
          payload.error ||
            'Không thể đổi trạng thái bài viết. Hãy mở trang sửa bài để bổ sung đủ trường SEO.',
        );
        return;
      }

      if (payload.revalidation && !payload.revalidation.ok && payload.revalidation.warning) {
        setNotice({ type: 'warning', text: payload.revalidation.warning });
      } else {
        setNotice({
          type: 'success',
          text: `Đã cập nhật trạng thái bài "${post.title}".`,
        });
      }
      await fetchPosts({ q, status, categoryId, page });
    } catch {
      setError('Lỗi kết nối khi cập nhật trạng thái bài viết.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    setNotice(null);
    setError(null);
    try {
      const res = await fetch(`/api/posts/${deleteTarget.id}`, { method: 'DELETE' });
      const payload = (await res.json()) as {
        error?: string;
        revalidation?: RevalidationResult;
      };
      if (!res.ok) {
        setError(payload.error || 'Không thể xóa bài viết.');
        return;
      }

      if (payload.revalidation && !payload.revalidation.ok && payload.revalidation.warning) {
        setNotice({ type: 'warning', text: payload.revalidation.warning });
      } else {
        setNotice({ type: 'success', text: `Đã xóa vĩnh viễn bài "${deleteTarget.title}".` });
      }
      setDeleteTarget(null);
      await fetchPosts({ q, status, categoryId, page });
    } catch {
      setError('Lỗi kết nối khi xóa bài viết.');
    } finally {
      setBusyId(null);
    }
  }

  function resetFilters() {
    setQ('');
    setStatus('');
    setCategoryId('');
    setPage(1);
  }

  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));
  const hasFilters = Boolean(q.trim() || status || categoryId);

  return (
    <div className="space-y-4">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-cms-ink">Bài viết</h1>
          <p className="mt-0.5 text-xs text-cms-muted">
            Quản lý nội dung review homestay, trạng thái SEO và xuất bản lên Blog.
          </p>
        </div>
        <Link
          href="/posts/new"
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-cms-primary px-3.5 py-2 text-xs font-medium text-white transition hover:bg-cms-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cms-accent"
        >
          <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Viết bài mới</span>
        </Link>
      </div>

      {/* Single-Row Unified Toolbar (Tabs + Counts + Search + Category + Refresh) */}
      <div className="flex flex-col gap-2.5 border-y border-cms-border py-2.5 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="Lọc theo trạng thái bài viết"
          className="flex flex-wrap items-center gap-1"
        >
          {STATUS_TABS.map((tab) => {
            const active = status === tab.value;
            const tabCount = data.counts[tab.countKey];
            return (
              <button
                key={tab.value || 'ALL'}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setStatus(tab.value);
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cms-accent ${
                  active
                    ? 'bg-cms-surface-hover font-semibold text-cms-ink ring-1 ring-inset ring-cms-border'
                    : 'text-cms-muted hover:bg-cms-surface-hover/70 hover:text-cms-ink'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`tabular-nums text-[11px] ${
                    active ? 'font-semibold text-cms-accent' : 'text-cms-soft'
                  }`}
                >
                  {tabCount}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap">
          <div className="relative min-w-0 flex-1 sm:w-52 sm:flex-none xl:w-64">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-cms-soft"
              aria-hidden="true"
            />
            <input
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm tiêu đề, slug, từ khóa..."
              className="h-8 w-full rounded-md border border-cms-border bg-cms-surface pl-8 pr-2.5 text-xs text-cms-ink placeholder:text-cms-soft focus:border-cms-accent focus:outline-none focus:ring-1 focus:ring-cms-accent"
            />
          </div>

          <select
            aria-label="Lọc theo danh mục"
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
            className="h-8 w-40 rounded-md border border-cms-border bg-cms-surface px-2.5 text-xs text-cms-ink focus:border-cms-accent focus:outline-none focus:ring-1 focus:ring-cms-accent xl:w-44"
          >
            <option value="">Tất cả danh mục</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => void fetchPosts({ q, status, categoryId, page })}
            aria-label="Làm mới danh sách bài viết"
            title="Làm mới"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-cms-border bg-cms-surface text-cms-muted transition hover:bg-cms-surface-hover hover:text-cms-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-cms-accent"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Notices & Errors */}
      {notice ? (
        <div
          role="status"
          className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
            notice.type === 'warning'
              ? 'border-amber-200 bg-cms-warning-soft text-cms-warning'
              : 'border-emerald-200 bg-cms-success-soft text-cms-success'
          }`}
        >
          {notice.type === 'warning' ? (
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : null}
          <span>{notice.text}</span>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-cms-danger-soft px-3.5 py-2.5 text-xs text-cms-danger"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void fetchPosts({ q, status, categoryId, page })}
            className="shrink-0 rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-cms-danger hover:bg-red-50"
          >
            Thử lại
          </button>
        </div>
      ) : null}

      {/* Table Container */}
      <div className="overflow-hidden rounded-lg border border-cms-border bg-cms-surface">
        {loading ? (
          <div className="divide-y divide-cms-border">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="flex items-center gap-3 px-4 py-3">
                <div className="h-8 w-12 shrink-0 animate-pulse rounded-md bg-cms-surface-hover" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="h-3.5 w-2/3 animate-pulse rounded bg-cms-surface-hover" />
                  <div className="h-3 w-1/3 animate-pulse rounded bg-cms-surface-hover" />
                </div>
                <div className="hidden h-3.5 w-24 animate-pulse rounded bg-cms-surface-hover md:block" />
                <div className="hidden h-3.5 w-20 animate-pulse rounded bg-cms-surface-hover md:block" />
              </div>
            ))}
          </div>
        ) : data.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <FileText className="h-9 w-9 text-cms-soft" aria-hidden="true" />
            <h2 className="mt-3 text-sm font-semibold text-cms-ink">
              {hasFilters ? 'Không tìm thấy bài viết nào phù hợp' : 'Chưa có bài viết nào'}
            </h2>
            <p className="mt-1 max-w-sm text-xs text-cms-muted">
              {hasFilters
                ? 'Thử xóa bộ lọc hoặc đổi từ khóa tìm kiếm.'
                : 'Bắt đầu viết bài review homestay đầu tiên để xuất bản lên Blog.'}
            </p>
            <div className="mt-4 flex items-center gap-2">
              {hasFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-md border border-cms-border bg-cms-surface px-3 py-1.5 text-xs font-medium text-cms-ink hover:bg-cms-surface-hover"
                >
                  Xóa bộ lọc
                </button>
              ) : null}
              <Link
                href="/posts/new"
                className="inline-flex items-center gap-1.5 rounded-md bg-cms-primary px-3.5 py-1.5 text-xs font-medium text-white hover:bg-cms-primary-hover"
              >
                <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Viết bài mới</span>
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Zero-overflow Desktop Table (table-fixed guarantees 100% visibility at 1280px) */}
            <div className="hidden md:block">
              <table className="w-full table-fixed border-collapse text-left text-xs">
                <colgroup>
                  <col />
                  <col className="w-[144px]" />
                  <col className="w-[114px]" />
                  <col className="w-[96px]" />
                  <col className="w-[180px]" />
                </colgroup>
                <thead className="border-b border-cms-border bg-cms-sidebar text-[11px] font-medium uppercase tracking-wider text-cms-muted">
                  <tr>
                    <th className="px-3.5 py-2.5">Bài viết</th>
                    <th className="px-3 py-2.5">Danh mục</th>
                    <th className="px-3 py-2.5">Trạng thái</th>
                    <th className="px-3 py-2.5">Cập nhật</th>
                    <th className="px-3 py-2.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cms-border">
                  {data.items.map((post) => {
                    const publicUrl = buildCanonicalPostUrl(blogUrl, post.slug);
                    const isBusy = busyId === post.id;
                    return (
                      <tr
                        key={post.id}
                        className="group transition-colors hover:bg-cms-surface-hover/60"
                      >
                        {/* Title + Slug + Keyword (flex min-w-0, never expands table) */}
                        <td className="px-3.5 py-2.5">
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="relative h-8 w-12 shrink-0 overflow-hidden rounded-md border border-cms-border bg-cms-sidebar">
                              {post.coverImageUrl ? (
                                <Image
                                  src={post.coverImageUrl}
                                  alt={post.coverImageAlt || post.title}
                                  fill
                                  className="object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-cms-soft">
                                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <Link
                                href={`/posts/${post.id}`}
                                title={post.title}
                                className="block truncate text-[13px] font-medium text-cms-ink transition hover:text-cms-accent"
                              >
                                {post.title}
                              </Link>
                              <div className="mt-0.5 flex min-w-0 items-center gap-1.5 text-[11px] text-cms-soft">
                                <span
                                  className="truncate font-mono"
                                  title={`/bai-viet/${post.slug}`}
                                >
                                  /bai-viet/{post.slug}
                                </span>
                                {post.targetKeyword ? (
                                  <>
                                    <span className="shrink-0" aria-hidden="true">
                                      ·
                                    </span>
                                    <span
                                      className="hidden truncate text-cms-muted xl:inline"
                                      title={`Từ khóa mục tiêu: ${post.targetKeyword}`}
                                    >
                                      {post.targetKeyword}
                                    </span>
                                  </>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Category */}
                        <td className="px-3 py-2.5">
                          <span
                            className="block truncate text-xs text-cms-muted"
                            title={post.category?.name ?? 'Chưa phân loại'}
                          >
                            {post.category ? post.category.name : 'Chưa phân loại'}
                          </span>
                        </td>

                        {/* Single-line Dot Status */}
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <PostStatusBadge status={post.status} />
                        </td>

                        {/* Updated Date (tabular-nums) + Author */}
                        <td className="px-3 py-2.5">
                          <p className="whitespace-nowrap tabular-nums text-xs text-cms-ink">
                            {formatShortDate(post.updatedAt)}
                          </p>
                          <p className="mt-0.5 truncate text-[11px] text-cms-soft">
                            {post.author.name}
                          </p>
                        </td>

                        {/* Compact Icon Actions (100% visible in viewport) */}
                        <td className="px-3 py-2.5">
                          <div className="flex items-center justify-end gap-1">
                            <Link
                              href={`/posts/${post.id}`}
                              title="Chỉnh sửa bài viết"
                              aria-label={`Sửa bài ${post.title}`}
                              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-transparent text-cms-muted transition hover:border-cms-border hover:bg-cms-surface hover:text-cms-ink focus-visible:outline-2 focus-visible:outline-cms-accent"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </Link>

                            {post.status === 'PUBLISHED' ? (
                              <>
                                <a
                                  href={publicUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Xem bài trên Blog"
                                  aria-label={`Xem bài ${post.title} trên Blog`}
                                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-transparent text-cms-muted transition hover:border-cms-accent-border hover:bg-cms-accent-soft hover:text-cms-accent focus-visible:outline-2 focus-visible:outline-cms-accent"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                </a>
                                <CopyLinkButton url={publicUrl} iconOnly />
                              </>
                            ) : null}

                            {post.status !== 'ARCHIVED' ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleQuickStatusChange(post, 'ARCHIVED')}
                                aria-label={`Lưu trữ bài ${post.title}`}
                                title="Chuyển sang Lưu trữ"
                                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-transparent text-cms-muted transition hover:border-cms-border hover:bg-cms-surface hover:text-cms-ink disabled:opacity-40"
                              >
                                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleQuickStatusChange(post, 'DRAFT')}
                                aria-label={`Chuyển bài ${post.title} về nháp`}
                                title="Khôi phục về Bản nháp"
                                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-transparent text-cms-muted transition hover:border-cms-border hover:bg-cms-surface hover:text-cms-ink disabled:opacity-40"
                              >
                                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            )}

                            {userRole === 'ADMIN' ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setDeleteTarget(post)}
                                aria-label={`Xóa vĩnh viễn bài ${post.title}`}
                                title="Xóa vĩnh viễn"
                                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-transparent text-cms-muted transition hover:border-red-200 hover:bg-cms-danger-soft hover:text-cms-danger disabled:opacity-40"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            ) : null}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Vertical Card Stack (375px+) */}
            <div className="divide-y divide-cms-border md:hidden">
              {data.items.map((post) => {
                const publicUrl = buildCanonicalPostUrl(blogUrl, post.slug);
                const isBusy = busyId === post.id;
                return (
                  <div key={post.id} className="space-y-2.5 p-3.5">
                    <div className="flex items-start justify-between gap-2.5">
                      <Link
                        href={`/posts/${post.id}`}
                        className="min-w-0 flex-1 text-sm font-semibold leading-snug text-cms-ink hover:text-cms-accent"
                      >
                        {post.title}
                      </Link>
                      <PostStatusBadge status={post.status} />
                    </div>
                    <p className="truncate font-mono text-[11px] text-cms-soft">
                      /bai-viet/{post.slug}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-cms-muted">
                      <span>{post.category?.name || 'Chưa phân loại'}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatShortDate(post.updatedAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{post.author.name}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <Link
                        href={`/posts/${post.id}`}
                        className="inline-flex items-center gap-1 rounded-md border border-cms-border bg-cms-surface px-2.5 py-1 text-xs font-medium text-cms-ink hover:bg-cms-surface-hover"
                      >
                        <Pencil className="h-3 w-3" aria-hidden="true" />
                        <span>Sửa</span>
                      </Link>
                      {post.status === 'PUBLISHED' ? (
                        <>
                          <a
                            href={publicUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md border border-cms-accent-border bg-cms-accent-soft px-2.5 py-1 text-xs font-medium text-cms-accent"
                          >
                            <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            <span>Xem Blog</span>
                          </a>
                          <CopyLinkButton url={publicUrl} compact />
                        </>
                      ) : null}
                      {post.status !== 'ARCHIVED' ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleQuickStatusChange(post, 'ARCHIVED')}
                          className="inline-flex items-center gap-1 rounded-md border border-cms-border px-2.5 py-1 text-xs font-medium text-cms-muted"
                        >
                          <Archive className="h-3 w-3" aria-hidden="true" />
                          <span>Lưu trữ</span>
                        </button>
                      ) : null}
                      {userRole === 'ADMIN' ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setDeleteTarget(post)}
                          className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2.5 py-1 text-xs font-medium text-cms-danger"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          <span>Xóa</span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 ? (
              <div className="flex items-center justify-between border-t border-cms-border bg-cms-sidebar px-3.5 py-2.5 text-xs text-cms-muted">
                <span className="tabular-nums">
                  Trang {data.page} / {totalPages} · {data.total} bài viết
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={page <= 1 || loading}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    aria-label="Trang trước"
                    className="rounded-md border border-cms-border bg-cms-surface p-1 hover:bg-cms-surface-hover disabled:opacity-40"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages || loading}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Trang sau"
                    className="rounded-md border border-cms-border bg-cms-surface p-1 hover:bg-cms-surface-hover disabled:opacity-40"
                  >
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xóa vĩnh viễn bài viết?"
        description={`Bài viết "${deleteTarget?.title ?? ''}" sẽ bị xóa khỏi hệ thống và không thể khôi phục.`}
        confirmLabel="Xóa vĩnh viễn"
        destructive
        loading={busyId !== null}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
