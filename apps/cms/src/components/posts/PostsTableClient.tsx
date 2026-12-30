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

const STATUS_TABS: ReadonlyArray<{ value: '' | PostStatus; label: string }> = [
  { value: '', label: 'Tất cả' },
  { value: 'PUBLISHED', label: 'Đã xuất bản' },
  { value: 'DRAFT', label: 'Bản nháp' },
  { value: 'ARCHIVED', label: 'Lưu trữ' },
];

function formatShortDate(iso: string | null): string {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(new Date(iso));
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-cms-ink">Quản lý bài viết</h1>
          <p className="mt-1 text-sm text-cms-muted">
            Soạn thảo review homestay, tối ưu SEO và xuất bản trực tiếp lên Blog.
          </p>
        </div>
        <Link
          href="/posts/new"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-cms-brand px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-cms-brand-hover"
        >
          <FilePlus2 className="h-4 w-4" aria-hidden="true" />
          <span>Viết bài mới</span>
        </Link>
      </div>

      {/* Compact Stats Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Tổng bài viết" value={data.counts.all} />
        <StatCard label="Đã xuất bản" value={data.counts.published} accent="text-cms-success" />
        <StatCard label="Bản nháp" value={data.counts.draft} accent="text-cms-warning" />
        <StatCard label="Lưu trữ" value={data.counts.archived} accent="text-slate-600" />
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-cms-border bg-cms-surface p-4 shadow-[var(--cms-shadow-sm)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {STATUS_TABS.map((tab) => {
              const active = status === tab.value;
              return (
                <button
                  key={tab.value || 'ALL'}
                  type="button"
                  onClick={() => {
                    setStatus(tab.value);
                    setPage(1);
                  }}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-cms-brand text-white'
                      : 'bg-cms-bg text-cms-muted hover:bg-cms-surface-subtle hover:text-cms-ink'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative min-w-[220px] flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-cms-soft"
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
                className="w-full rounded-xl border border-cms-border bg-cms-bg py-2 pl-9 pr-3 text-sm text-cms-ink focus:border-cms-brand focus:bg-cms-surface focus:outline-none"
              />
            </div>

            <select
              aria-label="Lọc theo danh mục"
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-cms-border bg-cms-bg px-3 py-2 text-sm text-cms-ink focus:border-cms-brand focus:bg-cms-surface focus:outline-none"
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
              className="inline-flex items-center justify-center rounded-xl border border-cms-border bg-cms-surface p-2 text-cms-muted hover:bg-cms-surface-subtle hover:text-cms-ink"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Notices & Errors */}
      {notice ? (
        <div
          role="status"
          className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm ${
            notice.type === 'warning'
              ? 'border-amber-300 bg-cms-warning-soft text-cms-warning'
              : 'border-emerald-200 bg-cms-success-soft text-cms-success'
          }`}
        >
          {notice.type === 'warning' ? (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          ) : null}
          <span>{notice.text}</span>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-cms-danger-soft px-4 py-3 text-sm text-cms-danger"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => void fetchPosts({ q, status, categoryId, page })}
            className="shrink-0 rounded-lg bg-white px-3 py-1 text-xs font-semibold text-cms-danger shadow-xs"
          >
            Thử lại
          </button>
        </div>
      ) : null}

      {/* Content Area: Loading / Empty / Table + Mobile Cards */}
      <div className="overflow-hidden rounded-2xl border border-cms-border bg-cms-surface shadow-[var(--cms-shadow-sm)]">
        {loading ? (
          <div className="divide-y divide-cms-border p-4">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="flex items-center gap-4 py-3.5">
                <div className="h-12 w-20 shrink-0 animate-pulse rounded-lg bg-cms-surface-subtle" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-2/3 animate-pulse rounded bg-cms-surface-subtle" />
                  <div className="h-3 w-1/3 animate-pulse rounded bg-cms-surface-subtle" />
                </div>
              </div>
            ))}
          </div>
        ) : data.items.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <FileText className="h-11 w-11 text-cms-soft" aria-hidden="true" />
            <h2 className="mt-3 text-base font-semibold text-cms-ink">
              {hasFilters ? 'Không tìm thấy bài viết nào phù hợp' : 'Chưa có bài viết nào'}
            </h2>
            <p className="mt-1 max-w-sm text-sm text-cms-muted">
              {hasFilters
                ? 'Thử xóa bộ lọc hoặc đổi từ khóa tìm kiếm.'
                : 'Bắt đầu viết bài review homestay đầu tiên để xuất bản lên Blog.'}
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              {hasFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-xl border border-cms-border bg-cms-surface px-4 py-2 text-sm font-medium text-cms-ink hover:bg-cms-surface-subtle"
                >
                  Xóa bộ lọc
                </button>
              ) : null}
              <Link
                href="/posts/new"
                className="inline-flex items-center gap-2 rounded-xl bg-cms-brand px-4 py-2 text-sm font-semibold text-white hover:bg-cms-brand-hover"
              >
                <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                <span>Viết bài mới</span>
              </Link>
            </div>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-cms-border bg-cms-bg text-xs font-semibold uppercase tracking-wide text-cms-muted">
                  <tr>
                    <th className="px-4 py-3">Bài viết</th>
                    <th className="px-4 py-3">Danh mục</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3">Cập nhật</th>
                    <th className="px-4 py-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cms-border">
                  {data.items.map((post) => {
                    const publicUrl = buildCanonicalPostUrl(blogUrl, post.slug);
                    const isBusy = busyId === post.id;
                    return (
                      <tr key={post.id} className="transition hover:bg-cms-bg/60">
                        <td className="px-4 py-3.5">
                          <div className="flex items-start gap-3">
                            <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded-lg border border-cms-border bg-cms-surface-subtle">
                              {post.coverImageUrl ? (
                                <Image
                                  src={post.coverImageUrl}
                                  alt={post.coverImageAlt || post.title}
                                  fill
                                  className="object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-cms-soft">
                                  <FileText className="h-4 w-4" aria-hidden="true" />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0 max-w-md">
                              <Link
                                href={`/posts/${post.id}`}
                                className="line-clamp-1 font-semibold text-cms-ink hover:text-cms-brand"
                              >
                                {post.title}
                              </Link>
                              <p className="mt-0.5 truncate font-mono text-xs text-cms-soft">
                                /bai-viet/{post.slug}
                              </p>
                              {post.targetKeyword ? (
                                <p className="mt-1 inline-flex rounded bg-cms-surface-subtle px-1.5 py-0.5 text-[11px] text-cms-muted">
                                  KW: {post.targetKeyword}
                                </p>
                              ) : null}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-cms-muted">
                          {post.category ? post.category.name : 'Chưa phân loại'}
                        </td>
                        <td className="px-4 py-3.5">
                          <PostStatusBadge status={post.status} />
                        </td>
                        <td className="px-4 py-3.5 text-xs text-cms-muted">
                          <p>{formatShortDate(post.updatedAt)}</p>
                          <p className="mt-0.5 text-[11px] text-cms-soft">{post.author.name}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {post.status === 'PUBLISHED' ? (
                              <>
                                <a
                                  href={publicUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Xem bài trên Blog"
                                  className="inline-flex items-center gap-1 rounded-lg border border-cms-brand-border bg-cms-brand-soft px-2.5 py-1.5 text-xs font-medium text-cms-brand hover:bg-teal-100"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                                  <span>Xem Blog</span>
                                </a>
                                <CopyLinkButton url={publicUrl} compact />
                              </>
                            ) : null}

                            <Link
                              href={`/posts/${post.id}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-cms-border bg-cms-surface px-2.5 py-1.5 text-xs font-medium text-cms-ink hover:border-cms-brand hover:text-cms-brand"
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Sửa</span>
                            </Link>

                            {post.status !== 'ARCHIVED' ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleQuickStatusChange(post, 'ARCHIVED')}
                                aria-label={`Lưu trữ bài ${post.title}`}
                                title="Chuyển sang Lưu trữ"
                                className="rounded-lg border border-cms-border p-1.5 text-cms-muted hover:bg-cms-surface-subtle hover:text-cms-ink disabled:opacity-50"
                              >
                                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleQuickStatusChange(post, 'DRAFT')}
                                className="rounded-lg border border-cms-border px-2 py-1.5 text-xs text-cms-muted hover:bg-cms-surface-subtle hover:text-cms-ink disabled:opacity-50"
                              >
                                Về nháp
                              </button>
                            )}

                            {userRole === 'ADMIN' ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setDeleteTarget(post)}
                                aria-label={`Xóa vĩnh viễn bài ${post.title}`}
                                title="Xóa vĩnh viễn"
                                className="rounded-lg border border-red-200 p-1.5 text-cms-danger hover:bg-cms-danger-soft disabled:opacity-50"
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

            {/* Mobile card list (375px+) */}
            <div className="divide-y divide-cms-border md:hidden">
              {data.items.map((post) => {
                const publicUrl = buildCanonicalPostUrl(blogUrl, post.slug);
                return (
                  <div key={post.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/posts/${post.id}`}
                        className="text-sm font-semibold text-cms-ink hover:text-cms-brand"
                      >
                        {post.title}
                      </Link>
                      <PostStatusBadge status={post.status} />
                    </div>
                    <p className="truncate font-mono text-xs text-cms-soft">/bai-viet/{post.slug}</p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-cms-muted">
                      <span>{post.category?.name || 'Chưa phân loại'}</span>
                      <span>·</span>
                      <span>{formatShortDate(post.updatedAt)}</span>
                      <span>·</span>
                      <span>{post.author.name}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Link
                        href={`/posts/${post.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-cms-border bg-cms-surface px-3 py-1.5 text-xs font-medium text-cms-ink"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Sửa</span>
                      </Link>
                      {post.status === 'PUBLISHED' ? (
                        <>
                          <a
                            href={publicUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-lg bg-cms-brand-soft px-3 py-1.5 text-xs font-medium text-cms-brand"
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Xem bài trên Blog</span>
                          </a>
                          <CopyLinkButton url={publicUrl} compact />
                        </>
                      ) : null}
                      {userRole === 'ADMIN' ? (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(post)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-medium text-cms-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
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
              <div className="flex items-center justify-between border-t border-cms-border px-4 py-3 text-xs text-cms-muted">
                <span>
                  Trang {data.page} / {totalPages} (tổng {data.total} bài viết)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={page <= 1 || loading}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    aria-label="Trang trước"
                    className="rounded-lg border border-cms-border p-1.5 hover:bg-cms-surface-subtle disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages || loading}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Trang sau"
                    className="rounded-lg border border-cms-border p-1.5 hover:bg-cms-surface-subtle disabled:opacity-40"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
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

function StatCard({
  label,
  value,
  accent = 'text-cms-ink',
}: {
  label: string;
  value: number;
  accent?: string;
}) {
  return (
    <div className="rounded-2xl border border-cms-border bg-cms-surface px-4 py-3.5 shadow-[var(--cms-shadow-sm)]">
      <p className="text-xs font-medium text-cms-muted">{label}</p>
      <p className={`mt-1 text-2xl font-bold tracking-tight ${accent}`}>{value}</p>
    </div>
  );
}
