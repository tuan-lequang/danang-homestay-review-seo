'use client';

import type { UserRole } from '@danang/shared';
import {
  AlertCircle,
  Check,
  Image as ImageIcon,
  Pencil,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import Image from 'next/image';
import { useCallback, useState } from 'react';
import { MediaPickerModal } from '@/components/media/MediaPickerModal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { CopyLinkButton } from '@/components/ui/CopyLinkButton';
import type { MediaListResult, MediaRecord } from '@/lib/services/media';

interface MediaLibraryClientProps {
  initialData: MediaListResult;
  userRole: UserRole;
}

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function MediaLibraryClient({ initialData, userRole }: MediaLibraryClientProps) {
  const isAdmin = userRole === 'ADMIN';
  const [data, setData] = useState(initialData);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingAlt, setEditingAlt] = useState('');
  const [savingAlt, setSavingAlt] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<MediaRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const reload = useCallback(async (query: string) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ pageSize: '36' });
      if (query.trim()) params.set('q', query.trim());
      const res = await fetch(`/api/media?${params.toString()}`);
      const payload = (await res.json()) as MediaListResult & { error?: string };
      if (!res.ok) throw new Error(payload.error || 'Không thể tải thư viện ảnh.');
      setData(payload);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Không thể tải thư viện ảnh.');
    } finally {
      setLoading(false);
    }
  }, []);

  async function handleSaveAlt(mediaId: string) {
    if (!editingAlt.trim()) return;
    setSavingAlt(true);
    setError(null);
    try {
      const res = await fetch(`/api/media/${mediaId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ altText: editingAlt.trim() }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || 'Không thể cập nhật mô tả ảnh.');
        return;
      }
      setEditingId(null);
      await reload(q);
    } catch {
      setError('Lỗi kết nối khi cập nhật mô tả ảnh.');
    } finally {
      setSavingAlt(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setError(null);
    try {
      const res = await fetch(`/api/media/${deleteTarget.id}`, { method: 'DELETE' });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(json.error || 'Không thể xóa ảnh.');
        return;
      }
      setDeleteTarget(null);
      await reload(q);
    } catch {
      setError('Lỗi kết nối khi xóa ảnh.');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-cms-ink">Thư viện ảnh</h1>
          <p className="mt-0.5 text-xs text-cms-muted">
            Ảnh tải lên Cloudinary được lưu tập trung để tái sử dụng cho ảnh bìa và nội dung bài viết.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setUploadOpen(true)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-cms-primary px-3.5 py-2 text-xs font-medium text-white hover:bg-cms-primary-hover"
        >
          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tải ảnh lên</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-2 border-y border-cms-border py-2.5">
        <div className="relative max-w-md flex-1">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-cms-soft"
            aria-hidden="true"
          />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void reload(q);
            }}
            placeholder="Tìm ảnh theo mô tả (alt) và nhấn Enter..."
            className="h-8 w-full rounded-md border border-cms-border bg-cms-surface pl-8 pr-2.5 text-xs text-cms-ink focus:border-cms-accent focus:outline-none focus:ring-1 focus:ring-cms-accent"
          />
        </div>
        <button
          type="button"
          onClick={() => void reload(q)}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-cms-border bg-cms-surface px-3 text-xs font-medium text-cms-ink hover:bg-cms-surface-hover"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Tìm</span>
        </button>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-red-200 bg-cms-danger-soft px-3.5 py-2.5 text-xs text-cms-danger"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {data.items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-cms-border-strong bg-cms-sidebar px-6 py-14 text-center">
          <ImageIcon className="h-9 w-9 text-cms-soft" aria-hidden="true" />
          <p className="mt-3 text-sm font-semibold text-cms-ink">Chưa có ảnh nào trong thư viện</p>
          <p className="mt-1 text-xs text-cms-muted">
            Tải ảnh homestay JPEG/PNG/WebP (≤ 5MB) kèm mô tả alt để dùng lại nhiều lần.
          </p>
          <button
            type="button"
            onClick={() => setUploadOpen(true)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-cms-primary px-3.5 py-1.5 text-xs font-medium text-white hover:bg-cms-primary-hover"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tải ảnh đầu tiên</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {data.items.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <div
                key={item.id}
                className="flex flex-col overflow-hidden rounded-lg border border-cms-border bg-cms-surface"
              >
                <div className="relative aspect-[16/10] w-full bg-cms-sidebar">
                  <Image
                    src={item.url}
                    alt={item.altText || 'Ảnh thư viện'}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between p-3">
                  <div>
                    {isEditing ? (
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={editingAlt}
                          onChange={(e) => setEditingAlt(e.target.value)}
                          maxLength={255}
                          className="min-w-0 flex-1 rounded-md border border-cms-accent px-2 py-1 text-xs text-cms-ink focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={savingAlt}
                          onClick={() => void handleSaveAlt(item.id)}
                          aria-label="Lưu mô tả ảnh"
                          className="rounded-md bg-cms-primary p-1.5 text-white"
                        >
                          <Check className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          aria-label="Hủy sửa mô tả ảnh"
                          className="rounded-md border border-cms-border p-1.5 text-cms-muted"
                        >
                          <X className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    ) : (
                      <p className="line-clamp-2 text-xs font-medium text-cms-ink">
                        {item.altText || 'Chưa có mô tả alt'}
                      </p>
                    )}
                    <p className="mt-1 tabular-nums text-[11px] text-cms-soft">
                      {formatSize(item.sizeBytes)}
                      {item.width && item.height ? ` · ${item.width}×${item.height}` : ''}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-1.5 border-t border-cms-border pt-2.5">
                    <CopyLinkButton url={item.url} label="Copy URL" compact />
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(item.id);
                          setEditingAlt(item.altText);
                        }}
                        aria-label="Sửa mô tả alt của ảnh"
                        title="Sửa mô tả alt"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-transparent text-cms-muted hover:border-cms-border hover:bg-cms-surface-hover hover:text-cms-ink"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      {isAdmin ? (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          aria-label="Xóa ảnh"
                          title="Xóa ảnh"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-transparent text-cms-muted hover:border-red-200 hover:bg-cms-danger-soft hover:text-cms-danger"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <MediaPickerModal
        open={uploadOpen}
        initialTab="upload"
        title="Tải ảnh mới lên thư viện Cloudinary"
        confirmLabel="Hoàn tất"
        onClose={() => setUploadOpen(false)}
        onSelect={() => {
          void reload(q);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xóa ảnh khỏi thư viện?"
        description="Ảnh sẽ bị xóa khỏi thư viện Media và Cloudinary. Lưu ý kiểm tra các bài viết đang sử dụng URL ảnh này."
        confirmLabel="Xóa ảnh"
        destructive
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
