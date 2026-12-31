'use client';

import { MEDIA_LIMITS } from '@danang/shared';
import {
  AlertCircle,
  Check,
  Image as ImageIcon,
  RefreshCw,
  Search,
  Upload,
  X,
} from 'lucide-react';
import Image from 'next/image';
import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import type { MediaRecord } from '@/lib/services/media';

export interface SelectedMediaPayload {
  id?: string;
  url: string;
  altText: string;
  width?: number | null;
  height?: number | null;
}

interface MediaPickerModalProps {
  open: boolean;
  title?: string;
  confirmLabel?: string;
  initialTab?: 'library' | 'upload';
  onClose: () => void;
  onSelect: (media: SelectedMediaPayload) => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function MediaPickerModal({
  open,
  title = 'Chọn hoặc tải ảnh lên',
  confirmLabel = 'Dùng ảnh này',
  initialTab = 'library',
  onClose,
  onSelect,
}: MediaPickerModalProps) {
  const [tab, setTab] = useState<'library' | 'upload'>(initialTab);
  const [items, setItems] = useState<MediaRecord[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selected, setSelected] = useState<MediaRecord | null>(null);
  const [selectedAlt, setSelectedAlt] = useState('');

  // Upload tab state
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadAlt, setUploadAlt] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const fetchMedia = useCallback(async (query: string) => {
    setLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams({ pageSize: '30' });
      if (query.trim()) {
        params.set('q', query.trim());
      }
      const res = await fetch(`/api/media?${params.toString()}`);
      const data = (await res.json()) as { items?: MediaRecord[]; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Không thể tải thư viện ảnh.');
      }
      setItems(data.items ?? []);
    } catch (err: unknown) {
      setLoadError(err instanceof Error ? err.message : 'Không thể tải thư viện ảnh.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setSelected(null);
    setSelectedAlt('');
    setUploadError(null);
    void fetchMedia('');
  }, [open, initialTab, fetchMedia]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => {
      void fetchMedia(search);
    }, 300);
    return () => clearTimeout(timer);
  }, [search, open, fetchMedia]);

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !uploading) {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, uploading, onClose]);

  if (!open) {
    return null;
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setUploadError(null);
    const chosen = event.target.files?.[0] ?? null;
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }

    if (!chosen) {
      setFile(null);
      return;
    }

    const allowed: readonly string[] = MEDIA_LIMITS.ALLOWED_IMAGE_MIME_TYPES;
    if (chosen.type === 'image/svg+xml' || chosen.name.toLowerCase().endsWith('.svg')) {
      setUploadError('Không cho phép tải lên tệp SVG. Vui lòng chọn ảnh JPEG, PNG hoặc WebP.');
      setFile(null);
      return;
    }

    if (chosen.type && !allowed.includes(chosen.type)) {
      setUploadError('Chỉ chấp nhận ảnh định dạng JPEG, PNG hoặc WebP.');
      setFile(null);
      return;
    }

    if (chosen.size > MEDIA_LIMITS.MAX_FILE_SIZE_BYTES) {
      setUploadError('Dung lượng ảnh vượt quá 5MB. Vui lòng nén ảnh trước khi tải lên.');
      setFile(null);
      return;
    }

    setFile(chosen);
    setPreviewUrl(URL.createObjectURL(chosen));
  }

  async function handleUploadSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setUploadError(null);

    if (!file) {
      setUploadError('Vui lòng chọn tệp ảnh.');
      return;
    }

    const trimmedAlt = uploadAlt.trim();
    if (!trimmedAlt) {
      setUploadError('Vui lòng nhập mô tả ảnh (alt) để tối ưu SEO và trợ năng.');
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('altText', trimmedAlt);

      const response = await fetch('/api/media/upload', {
        method: 'POST',
        body: formData,
      });
      const data = (await response.json()) as { media?: MediaRecord; error?: string };

      if (!response.ok || !data.media) {
        setUploadError(data.error || 'Tải ảnh lên thất bại.');
        return;
      }

      onSelect({
        id: data.media.id,
        url: data.media.url,
        altText: data.media.altText,
        width: data.media.width,
        height: data.media.height,
      });

      setFile(null);
      setUploadAlt('');
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
      onClose();
    } catch {
      setUploadError('Lỗi kết nối khi tải ảnh lên Cloudinary. Vui lòng thử lại.');
    } finally {
      setUploading(false);
    }
  }

  function handleConfirmLibrarySelection() {
    if (!selected) return;
    const alt = selectedAlt.trim();
    if (!alt) {
      setLoadError('Vui lòng nhập mô tả ảnh (alt) trước khi chèn ảnh.');
      return;
    }
    onSelect({
      id: selected.id,
      url: selected.url,
      altText: alt,
      width: selected.width,
      height: selected.height,
    });
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/45 p-3 backdrop-blur-[1px] sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="media-picker-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-lg border border-cms-border bg-cms-surface shadow-[var(--cms-shadow-md)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-cms-border px-5 py-3.5">
          <h2 id="media-picker-title" className="text-sm font-semibold text-cms-ink">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại chọn ảnh"
            className="rounded-md p-1 text-cms-soft hover:bg-cms-surface-hover hover:text-cms-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-cms-border bg-cms-sidebar px-5 pt-2">
          <button
            type="button"
            onClick={() => setTab('library')}
            className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition ${
              tab === 'library'
                ? 'border-cms-accent font-semibold text-cms-ink'
                : 'border-transparent text-cms-muted hover:text-cms-ink'
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Thư viện ảnh đã tải</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('upload')}
            className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-xs font-medium transition ${
              tab === 'upload'
                ? 'border-cms-accent font-semibold text-cms-ink'
                : 'border-transparent text-cms-muted hover:text-cms-ink'
            }`}
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Tải ảnh mới lên</span>
          </button>
        </div>

        {/* Content */}
        {tab === 'library' ? (
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex items-center gap-2 border-b border-cms-border px-5 py-2.5">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-cms-soft"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm ảnh theo mô tả (alt)..."
                  className="h-8 w-full rounded-md border border-cms-border bg-cms-surface pl-8 pr-2.5 text-xs text-cms-ink focus:border-cms-accent focus:outline-none focus:ring-1 focus:ring-cms-accent"
                />
              </div>
              <button
                type="button"
                onClick={() => void fetchMedia(search)}
                aria-label="Tải lại danh sách ảnh"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-cms-border text-cms-muted hover:bg-cms-surface-hover hover:text-cms-ink"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {loadError ? (
                <div className="mb-3 flex items-center justify-between rounded-md border border-red-200 bg-cms-danger-soft px-3.5 py-2.5 text-xs text-cms-danger">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{loadError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void fetchMedia(search)}
                    className="rounded-md border border-red-200 bg-white px-2.5 py-1 text-xs font-medium text-cms-danger"
                  >
                    Thử lại
                  </button>
                </div>
              ) : null}

              {loading ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="aspect-[16/10] animate-pulse rounded-md bg-cms-surface-hover"
                    />
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-cms-border-strong bg-cms-sidebar px-6 py-10 text-center">
                  <ImageIcon className="h-8 w-8 text-cms-soft" aria-hidden="true" />
                  <p className="mt-2.5 text-xs font-semibold text-cms-ink">
                    Chưa có ảnh nào phù hợp
                  </p>
                  <p className="mt-1 text-[11px] text-cms-muted">
                    Tải ảnh homestay lên Cloudinary để dùng lại cho nhiều bài viết.
                  </p>
                  <button
                    type="button"
                    onClick={() => setTab('upload')}
                    className="mt-3.5 inline-flex items-center gap-1.5 rounded-md bg-cms-primary px-3.5 py-1.5 text-xs font-medium text-white hover:bg-cms-primary-hover"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Tải ảnh đầu tiên</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {items.map((item) => {
                    const isSelected = selected?.id === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSelected(item);
                          setSelectedAlt(item.altText);
                          setLoadError(null);
                        }}
                        className={`group relative overflow-hidden rounded-md border text-left transition ${
                          isSelected
                            ? 'border-cms-accent ring-1 ring-cms-accent'
                            : 'border-cms-border hover:border-cms-border-strong'
                        }`}
                      >
                        <div className="relative aspect-[16/10] w-full bg-cms-sidebar">
                          <Image
                            src={item.url}
                            alt={item.altText || 'Ảnh thư viện'}
                            fill
                            sizes="(max-width: 640px) 50vw, 240px"
                            className="object-cover"
                          />
                          {isSelected ? (
                            <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-cms-accent text-white shadow">
                              <Check className="h-3 w-3" aria-hidden="true" />
                            </span>
                          ) : null}
                        </div>
                        <div className="bg-cms-surface p-2">
                          <p className="truncate text-xs font-medium text-cms-ink">
                            {item.altText || 'Chưa có mô tả alt'}
                          </p>
                          <p className="mt-0.5 tabular-nums text-[11px] text-cms-soft">
                            {formatFileSize(item.sizeBytes)}
                            {item.width && item.height ? ` · ${item.width}×${item.height}` : ''}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Selection footer */}
            <div className="border-t border-cms-border bg-cms-sidebar px-5 py-3">
              {selected ? (
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end">
                  <div className="flex-1">
                    <label
                      htmlFor="selected-media-alt"
                      className="block text-[11px] font-medium text-cms-ink"
                    >
                      Mô tả ảnh (alt) <span className="text-cms-danger">*</span>
                    </label>
                    <input
                      id="selected-media-alt"
                      type="text"
                      value={selectedAlt}
                      onChange={(e) => setSelectedAlt(e.target.value)}
                      maxLength={255}
                      placeholder="VD: Ban công homestay Mỹ Khê nhìn ra biển buổi sáng"
                      className="mt-1 h-8 w-full rounded-md border border-cms-border bg-cms-surface px-2.5 text-xs text-cms-ink focus:border-cms-accent focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleConfirmLibrarySelection}
                    className="h-8 shrink-0 rounded-md bg-cms-primary px-3.5 text-xs font-medium text-white hover:bg-cms-primary-hover"
                  >
                    {confirmLabel}
                  </button>
                </div>
              ) : (
                <p className="text-xs text-cms-muted">
                  Chọn 1 ảnh ở trên để xem và xác nhận mô tả <code className="font-mono">alt</code>.
                </p>
              )}
            </div>
          </div>
        ) : (
          <form onSubmit={handleUploadSubmit} className="space-y-4 overflow-y-auto p-5">
            {uploadError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md border border-red-200 bg-cms-danger-soft px-3 py-2.5 text-xs text-cms-danger"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{uploadError}</span>
              </div>
            ) : null}

            <div className="rounded-lg border border-dashed border-cms-border-strong bg-cms-sidebar p-5 text-center">
              {previewUrl ? (
                <div className="mx-auto max-w-md space-y-2.5">
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-md border border-cms-border bg-cms-surface">
                    <Image
                      src={previewUrl}
                      alt="Xem trước ảnh tải lên"
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-cms-muted">
                    <span className="truncate font-medium text-cms-ink">{file?.name}</span>
                    <span className="tabular-nums">{file ? formatFileSize(file.size) : ''}</span>
                  </div>
                </div>
              ) : (
                <div className="py-3">
                  <Upload className="mx-auto h-7 w-7 text-cms-accent" aria-hidden="true" />
                  <p className="mt-2 text-xs font-semibold text-cms-ink">
                    Chọn ảnh từ máy tính để tải lên Cloudinary
                  </p>
                  <p className="mt-1 text-[11px] text-cms-muted">
                    Hỗ trợ JPEG, PNG, WebP tối đa 5MB (khuyến nghị &lt; 2MB để Blog tải nhanh). Không hỗ trợ SVG.
                  </p>
                </div>
              )}

              <label className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-cms-border bg-cms-surface px-3.5 py-1.5 text-xs font-medium text-cms-ink transition hover:bg-cms-surface-hover">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{file ? 'Chọn ảnh khác' : 'Chọn tệp ảnh'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            </div>

            <div>
              <label htmlFor="upload-media-alt" className="block text-xs font-medium text-cms-ink">
                Mô tả ảnh (thuộc tính <code className="font-mono text-[11px]">alt</code>){' '}
                <span className="text-cms-danger">*</span>
              </label>
              <input
                id="upload-media-alt"
                type="text"
                required
                maxLength={255}
                value={uploadAlt}
                onChange={(e) => setUploadAlt(e.target.value)}
                placeholder="VD: Phòng ngủ gỗ ấm áp tại homestay An Thượng Đà Nẵng"
                className="mt-1.5 w-full rounded-md border border-cms-border bg-cms-surface px-3 py-2 text-xs text-cms-ink focus:border-cms-accent focus:outline-none focus:ring-1 focus:ring-cms-accent"
              />
              <p className="mt-1 text-[11px] text-cms-muted">
                Bắt buộc cho SEO hình ảnh Google và trợ năng người dùng.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                disabled={uploading}
                className="rounded-md border border-cms-border bg-cms-surface px-3.5 py-1.5 text-xs font-medium text-cms-ink hover:bg-cms-surface-hover disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={uploading || !file || !uploadAlt.trim()}
                className="rounded-md bg-cms-primary px-4 py-1.5 text-xs font-medium text-white hover:bg-cms-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                {uploading ? 'Đang tải lên Cloudinary...' : 'Tải lên & Chọn ảnh'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
