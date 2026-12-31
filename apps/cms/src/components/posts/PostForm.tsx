'use client';

import {
  buildCanonicalPostUrl,
  getPostSchemaForStatus,
  slugifyVietnamese,
  type PostStatus,
  type UserRole,
} from '@danang/shared';
import type { DuplicateKeywordConflict } from '@danang/db';
import {
  AlertCircle,
  AlertTriangle,
  Archive,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  Plus,
  RefreshCw,
  Save,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState, type FormEvent } from 'react';
import { TiptapEditor } from '@/components/editor/TiptapEditor';
import {
  MediaPickerModal,
  type SelectedMediaPayload,
} from '@/components/media/MediaPickerModal';
import { SeoPanel } from '@/components/posts/SeoPanel';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { CopyLinkButton } from '@/components/ui/CopyLinkButton';
import { PostStatusBadge } from '@/components/ui/StatusBadge';
import type { RevalidationResult } from '@/lib/revalidate';
import type { CmsPostDetail } from '@/lib/services/posts';
import type { CategoryWithCount, TagWithCount } from '@/lib/services/taxonomies';

interface PostFormProps {
  mode: 'create' | 'edit';
  initialPost?: CmsPostDetail;
  categories: CategoryWithCount[];
  initialTags: TagWithCount[];
  blogUrl: string;
  userRole: UserRole;
}

interface SaveApiResponse {
  post?: CmsPostDetail;
  redirectCreated?: boolean;
  revalidation?: RevalidationResult;
  keywordWarnings?: DuplicateKeywordConflict[];
  error?: string;
  fieldErrors?: Record<string, string>;
}

export function PostForm({
  mode,
  initialPost,
  categories,
  initialTags,
  blogUrl,
  userRole,
}: PostFormProps) {
  const router = useRouter();
  const [postId, setPostId] = useState<string | undefined>(initialPost?.id);
  const [status, setStatus] = useState<PostStatus>(initialPost?.status ?? 'DRAFT');
  const [wasEverPublished, setWasEverPublished] = useState<boolean>(
    Boolean(initialPost && (initialPost.status === 'PUBLISHED' || initialPost.publishedAt !== null)),
  );
  const [savedSlug, setSavedSlug] = useState<string>(initialPost?.slug ?? '');

  const [title, setTitle] = useState(initialPost?.title ?? '');
  const [slug, setSlug] = useState(initialPost?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(mode === 'edit');
  const [excerpt, setExcerpt] = useState(initialPost?.excerpt ?? '');
  const [content, setContent] = useState(initialPost?.content ?? '');
  const [coverImageUrl, setCoverImageUrl] = useState(initialPost?.coverImageUrl ?? '');
  const [coverImageAlt, setCoverImageAlt] = useState(initialPost?.coverImageAlt ?? '');
  const [categoryId, setCategoryId] = useState(initialPost?.categoryId ?? '');
  const [tagIds, setTagIds] = useState<string[]>(initialPost?.tagIds ?? []);
  const [metaTitle, setMetaTitle] = useState(initialPost?.metaTitle ?? '');
  const [metaDescription, setMetaDescription] = useState(initialPost?.metaDescription ?? '');
  const [targetKeyword, setTargetKeyword] = useState(initialPost?.targetKeyword ?? '');
  const [canonicalUrl, setCanonicalUrl] = useState(initialPost?.canonicalUrl ?? '');

  // Tags & quick-create tag state
  const [tagsList, setTagsList] = useState<TagWithCount[]>(initialTags);
  const [tagFilter, setTagFilter] = useState('');
  const [newTagName, setNewTagName] = useState('');
  const [creatingTag, setCreatingTag] = useState(false);
  const [tagError, setTagError] = useState<string | null>(null);

  // Media picker modal for Cover / OG Image
  const [coverModalOpen, setCoverModalOpen] = useState(false);
  const [coverModalTab, setCoverModalTab] = useState<'library' | 'upload'>('library');

  // Form feedback state
  const [savingStatus, setSavingStatus] = useState<PostStatus | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [revalidationWarning, setRevalidationWarning] = useState<string | null>(null);
  const [retryingRevalidate, setRetryingRevalidate] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const filteredTags = useMemo(() => {
    const q = tagFilter.trim().toLowerCase();
    if (!q) return tagsList;
    return tagsList.filter(
      (tag) => tag.name.toLowerCase().includes(q) || tag.slug.toLowerCase().includes(q),
    );
  }, [tagsList, tagFilter]);

  const publicUrl = useMemo(() => {
    const effectiveSlug = (savedSlug || slug).trim();
    if (!effectiveSlug) return '';
    return buildCanonicalPostUrl(blogUrl, effectiveSlug);
  }, [blogUrl, savedSlug, slug]);

  function handleTitleChange(nextTitle: string) {
    setTitle(nextTitle);
    if (!slugTouched) {
      setSlug(slugifyVietnamese(nextTitle));
    }
  }

  function handleToggleTag(id: string) {
    setTagIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }

  async function handleQuickCreateTag(event: FormEvent) {
    event.preventDefault();
    const trimmed = newTagName.trim();
    if (!trimmed) return;

    setCreatingTag(true);
    setTagError(null);
    try {
      const res = await fetch('/api/tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: trimmed, quick: true }),
      });
      const data = (await res.json()) as { tag?: TagWithCount; error?: string };
      if (!res.ok || !data.tag) {
        setTagError(data.error || 'Không thể tạo tag mới.');
        return;
      }

      const createdTag = data.tag;
      setTagsList((prev) => {
        if (prev.some((t) => t.id === createdTag.id)) {
          return prev;
        }
        return [...prev, createdTag].sort((a, b) => a.name.localeCompare(b.name, 'vi'));
      });
      setTagIds((prev) => (prev.includes(createdTag.id) ? prev : [...prev, createdTag.id]));
      setNewTagName('');
    } catch {
      setTagError('Lỗi kết nối khi tạo tag mới.');
    } finally {
      setCreatingTag(false);
    }
  }

  function handleCoverSelected(media: SelectedMediaPayload) {
    setCoverImageUrl(media.url);
    if (media.altText) {
      setCoverImageAlt(media.altText);
    }
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next.coverImageUrl;
      delete next.coverImageAlt;
      return next;
    });
  }

  async function handleSave(targetStatus: PostStatus) {
    setErrorMessage(null);
    setSuccessMessage(null);
    setRevalidationWarning(null);
    setFieldErrors({});

    const payload = {
      status: targetStatus,
      title,
      slug: slug.trim() || null,
      excerpt: excerpt.trim() || null,
      content,
      coverImageUrl: coverImageUrl.trim() || null,
      coverImageAlt: coverImageAlt.trim() || null,
      categoryId: categoryId || null,
      tagIds,
      metaTitle: metaTitle.trim() || null,
      metaDescription: metaDescription.trim() || null,
      targetKeyword: targetKeyword.trim() || null,
      canonicalUrl: canonicalUrl.trim() || null,
    };

    const schema = getPostSchemaForStatus(targetStatus);
    const localCheck = schema.safeParse(payload);
    if (!localCheck.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of localCheck.error.issues) {
        const key = issue.path.join('.') || '_form';
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      setErrorMessage(
        targetStatus === 'PUBLISHED'
          ? `Chưa đủ thông tin để xuất bản: ${localCheck.error.issues[0]?.message ?? 'Vui lòng kiểm tra các ô báo đỏ.'}`
          : localCheck.error.issues[0]?.message ?? 'Vui lòng kiểm tra lại dữ liệu.',
      );
      return;
    }

    setSavingStatus(targetStatus);
    try {
      const isExisting = Boolean(postId);
      const endpoint = isExisting ? `/api/posts/${postId}` : '/api/posts';
      const method = isExisting ? 'PATCH' : 'POST';

      const response = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await response.json()) as SaveApiResponse;
      if (!response.ok || !data.post) {
        setFieldErrors(data.fieldErrors ?? {});
        setErrorMessage(data.error || 'Không thể lưu bài viết. Vui lòng thử lại.');
        return;
      }

      const saved = data.post;
      setPostId(saved.id);
      setStatus(saved.status);
      setSlug(saved.slug);
      setSavedSlug(saved.slug);
      setSlugTouched(true);
      setWasEverPublished(saved.status === 'PUBLISHED' || saved.publishedAt !== null);

      const statusLabel =
        saved.status === 'PUBLISHED'
          ? isExisting
            ? 'Đã cập nhật bài viết xuất bản thành công.'
            : 'Đã xuất bản bài viết thành công!'
          : saved.status === 'ARCHIVED'
            ? 'Đã chuyển bài viết sang trạng thái Lưu trữ.'
            : 'Đã lưu bản nháp thành công.';

      setSuccessMessage(
        data.redirectCreated
          ? `${statusLabel} Hệ thống đã tự tạo chuyển hướng 301 từ URL cũ sang URL mới.`
          : statusLabel,
      );

      if (data.revalidation && !data.revalidation.ok && data.revalidation.warning) {
        setRevalidationWarning(data.revalidation.warning);
      }

      if (!isExisting) {
        router.replace(`/posts/${saved.id}`);
      } else {
        router.refresh();
      }
    } catch {
      setErrorMessage('Lỗi kết nối máy chủ khi lưu bài viết.');
    } finally {
      setSavingStatus(null);
    }
  }

  async function handleRetryRevalidate() {
    if (!postId) return;
    setRetryingRevalidate(true);
    try {
      const res = await fetch(`/api/posts/${postId}/revalidate`, { method: 'POST' });
      const data = (await res.json()) as { revalidation?: RevalidationResult; error?: string };
      if (res.ok && data.revalidation?.ok) {
        setRevalidationWarning(null);
        setSuccessMessage('Đã đồng bộ cache bài viết sang Blog thành công.');
      } else {
        setRevalidationWarning(
          data.revalidation?.warning ||
            data.error ||
            'Blog vẫn chưa phản hồi. Hãy kiểm tra dịch vụ Blog và thử lại sau.',
        );
      }
    } catch {
      setRevalidationWarning('Không thể kết nối tới API đồng bộ Blog lúc này.');
    } finally {
      setRetryingRevalidate(false);
    }
  }

  async function handleConfirmDelete() {
    if (!postId) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/posts/${postId}`, { method: 'DELETE' });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMessage(data.error || 'Không thể xóa bài viết.');
        setDeleteDialogOpen(false);
        return;
      }
      router.push('/posts');
      router.refresh();
    } catch {
      setErrorMessage('Lỗi kết nối khi xóa bài viết.');
      setDeleteDialogOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5 pb-12">
      {/* Sticky Minimal Top Action Bar */}
      <div className="sticky top-0 z-20 -mx-4 border-b border-cms-border bg-cms-bg/95 px-4 py-2.5 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-7 lg:px-7">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/posts"
              className="inline-flex items-center gap-1 rounded-md border border-cms-border bg-cms-surface px-2.5 py-1.5 text-xs font-medium text-cms-ink hover:bg-cms-surface-hover"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Bài viết</span>
            </Link>
            <div className="flex items-center gap-2.5">
              <h1 className="text-sm font-semibold text-cms-ink sm:text-base">
                {postId ? 'Chỉnh sửa bài viết' : 'Viết bài mới'}
              </h1>
              <PostStatusBadge status={status} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {postId && userRole === 'ADMIN' ? (
              <button
                type="button"
                onClick={() => setDeleteDialogOpen(true)}
                disabled={savingStatus !== null}
                title="Xóa vĩnh viễn bài viết"
                className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-cms-surface px-2.5 py-1.5 text-xs font-medium text-cms-danger transition hover:bg-cms-danger-soft disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Xóa</span>
              </button>
            ) : null}

            {postId ? (
              <button
                type="button"
                onClick={() => void handleSave('ARCHIVED')}
                disabled={savingStatus !== null}
                className="inline-flex items-center gap-1.5 rounded-md border border-cms-border bg-cms-surface px-2.5 py-1.5 text-xs font-medium text-cms-muted transition hover:bg-cms-surface-hover hover:text-cms-ink disabled:opacity-50"
              >
                <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{savingStatus === 'ARCHIVED' ? 'Đang lưu trữ...' : 'Lưu trữ'}</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => void handleSave('DRAFT')}
              disabled={savingStatus !== null}
              className="inline-flex items-center gap-1.5 rounded-md border border-cms-border-strong bg-cms-surface px-3 py-1.5 text-xs font-medium text-cms-ink transition hover:bg-cms-surface-hover disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{savingStatus === 'DRAFT' ? 'Đang lưu...' : 'Lưu nháp'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleSave('PUBLISHED')}
              disabled={savingStatus !== null}
              className="inline-flex items-center gap-1.5 rounded-md bg-cms-primary px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-cms-primary-hover disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {savingStatus === 'PUBLISHED'
                  ? 'Đang xuất bản...'
                  : status === 'PUBLISHED'
                    ? 'Cập nhật xuất bản'
                    : 'Xuất bản'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Feedback Banners */}
      {errorMessage ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-cms-danger-soft px-3.5 py-2.5 text-xs text-cms-danger"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      ) : null}

      {successMessage ? (
        <div
          role="status"
          className="flex flex-col gap-2.5 rounded-lg border border-emerald-200 bg-cms-success-soft px-3.5 py-2.5 text-xs text-cms-success sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="font-medium">{successMessage}</span>
          </div>
          {status === 'PUBLISHED' && publicUrl ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <a
                href={publicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md bg-cms-primary px-2.5 py-1 text-xs font-medium text-white hover:bg-cms-primary-hover"
              >
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                <span>Xem bài trên Blog</span>
              </a>
              <CopyLinkButton url={publicUrl} compact />
            </div>
          ) : null}
        </div>
      ) : null}

      {/* Always-available Published Share Bar */}
      {!successMessage && status === 'PUBLISHED' && publicUrl ? (
        <div className="flex flex-col gap-2 rounded-lg border border-cms-border bg-cms-sidebar px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-cms-muted">Đường dẫn công khai trên Blog</p>
            <p className="truncate font-mono text-xs text-cms-ink">{publicUrl}</p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <a
              href={publicUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-cms-accent-border bg-cms-accent-soft px-2.5 py-1 text-xs font-medium text-cms-accent hover:bg-[#faeae2]"
            >
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
              <span>Xem bài trên Blog</span>
            </a>
            <CopyLinkButton url={publicUrl} compact />
          </div>
        </div>
      ) : null}

      {/* Soft Revalidation Warning Banner */}
      {revalidationWarning ? (
        <div
          role="status"
          className="flex flex-col gap-2.5 rounded-lg border border-amber-200 bg-cms-warning-soft px-3.5 py-2.5 text-xs text-cms-warning sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{revalidationWarning}</span>
          </div>
          {postId ? (
            <button
              type="button"
              onClick={() => void handleRetryRevalidate()}
              disabled={retryingRevalidate}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-amber-300 bg-white px-2.5 py-1 text-xs font-medium text-cms-warning hover:bg-amber-50 disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3 w-3 ${retryingRevalidate ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{retryingRevalidate ? 'Đang thử lại...' : 'Thử đồng bộ lại'}</span>
            </button>
          ) : null}
        </div>
      ) : null}

      {/* Main 2-column Workspace */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left: Content & Cover Image */}
        <div className="space-y-5 xl:col-span-8">
          {/* Title & Excerpt */}
          <section className="space-y-4 rounded-lg border border-cms-border bg-cms-surface p-4">
            <div>
              <label htmlFor="post-title" className="block text-xs font-semibold text-cms-ink">
                Tiêu đề bài viết (H1 trên Blog) <span className="text-cms-danger">*</span>
              </label>
              <input
                id="post-title"
                type="text"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                maxLength={255}
                placeholder="VD: Review Top 8 Homestay Gần Biển Mỹ Khê Đà Nẵng Đẹp & Đáng Tiền 2026"
                className="mt-1.5 w-full rounded-md border border-cms-border bg-cms-surface px-3 py-2 text-base font-semibold text-cms-ink placeholder:font-normal placeholder:text-cms-soft focus:border-cms-accent focus:outline-none focus:ring-1 focus:ring-cms-accent"
              />
              {fieldErrors.title ? (
                <p className="mt-1 text-xs text-cms-danger">{fieldErrors.title}</p>
              ) : null}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="post-excerpt" className="block text-xs font-semibold text-cms-ink">
                  Mô tả ngắn (Excerpt) <span className="text-cms-danger">*</span>
                </label>
                <span className="tabular-nums text-[11px] text-cms-soft">
                  {excerpt.length} / 500 ký tự
                </span>
              </div>
              <textarea
                id="post-excerpt"
                rows={3}
                value={excerpt}
                onChange={(e) => setExcerpt(e.target.value)}
                maxLength={500}
                placeholder="Tóm tắt 2–3 câu ngắn gọn hiển thị ngoài danh sách bài viết trên Blog..."
                className="mt-1.5 w-full rounded-md border border-cms-border bg-cms-surface px-3 py-2 text-sm text-cms-ink placeholder:text-cms-soft focus:border-cms-accent focus:outline-none focus:ring-1 focus:ring-cms-accent"
              />
              {fieldErrors.excerpt ? (
                <p className="mt-1 text-xs text-cms-danger">{fieldErrors.excerpt}</p>
              ) : null}
            </div>
          </section>

          {/* Dedicated Cover / OG Image Section */}
          <section className="rounded-lg border border-cms-border bg-cms-surface p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-xs font-semibold text-cms-ink">
                  Ảnh bìa bài viết (Cover / OG Image) <span className="text-cms-danger">*</span>
                </h2>
                <p className="mt-0.5 text-[11px] text-cms-muted">
                  Hiển thị trên thẻ bài viết, đầu trang chi tiết và khi chia sẻ Facebook / Zalo.
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setCoverModalTab('library');
                    setCoverModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md border border-cms-border bg-cms-surface px-2.5 py-1.5 text-xs font-medium text-cms-ink hover:bg-cms-surface-hover"
                >
                  <ImageIcon className="h-3.5 w-3.5 text-cms-muted" aria-hidden="true" />
                  <span>Chọn từ thư viện</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCoverModalTab('upload');
                    setCoverModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-md bg-cms-primary px-2.5 py-1.5 text-xs font-medium text-white hover:bg-cms-primary-hover"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Tải ảnh mới</span>
                </button>
              </div>
            </div>

            {coverImageUrl ? (
              <div className="mt-3.5 grid grid-cols-1 gap-4 sm:grid-cols-12">
                <div className="relative aspect-[16/9] overflow-hidden rounded-md border border-cms-border bg-cms-sidebar sm:col-span-5">
                  <Image
                    src={coverImageUrl}
                    alt={coverImageAlt || 'Ảnh bìa bài viết'}
                    fill
                    className="object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setCoverImageUrl('');
                      setCoverImageAlt('');
                    }}
                    aria-label="Gỡ ảnh bìa"
                    className="absolute right-2 top-2 rounded-md bg-zinc-950/70 p-1 text-white hover:bg-zinc-950"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
                <div className="space-y-2.5 sm:col-span-7">
                  <div>
                    <label
                      htmlFor="cover-image-alt"
                      className="block text-xs font-medium text-cms-ink"
                    >
                      Mô tả ảnh bìa (<code className="font-mono font-normal">alt</code>){' '}
                      <span className="text-cms-danger">*</span>
                    </label>
                    <input
                      id="cover-image-alt"
                      type="text"
                      value={coverImageAlt}
                      onChange={(e) => setCoverImageAlt(e.target.value)}
                      maxLength={255}
                      placeholder="Mô tả rõ không gian homestay trong ảnh bìa..."
                      className="mt-1 w-full rounded-md border border-cms-border bg-cms-surface px-3 py-1.5 text-xs text-cms-ink focus:border-cms-accent focus:outline-none focus:ring-1 focus:ring-cms-accent"
                    />
                    {fieldErrors.coverImageAlt ? (
                      <p className="mt-1 text-xs text-cms-danger">{fieldErrors.coverImageAlt}</p>
                    ) : null}
                  </div>
                  <div>
                    <p className="text-[11px] font-medium text-cms-muted">URL ảnh bìa</p>
                    <p className="mt-0.5 truncate rounded-md border border-cms-border bg-cms-sidebar px-2.5 py-1 font-mono text-[11px] text-cms-soft">
                      {coverImageUrl}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-3.5 flex flex-col items-center justify-center rounded-md border border-dashed border-cms-border-strong bg-cms-sidebar px-4 py-7 text-center">
                <ImageIcon className="h-7 w-7 text-cms-soft" aria-hidden="true" />
                <p className="mt-2 text-xs font-medium text-cms-ink">Chưa chọn ảnh bìa</p>
                <p className="mt-0.5 text-[11px] text-cms-muted">
                  Tỉ lệ đẹp nhất là 16:9 hoặc 16:10 (JPEG, PNG, WebP ≤ 5MB).
                </p>
              </div>
            )}

            {fieldErrors.coverImageUrl ? (
              <p className="mt-2 text-xs text-cms-danger">{fieldErrors.coverImageUrl}</p>
            ) : null}
          </section>

          {/* Tiptap Rich Text Editor */}
          <section className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-cms-ink">
                Nội dung bài viết <span className="text-cms-danger">*</span>
              </h2>
              <span className="text-[11px] text-cms-muted">
                Dùng H2 / H3 chia mục rõ ràng (H1 tự gắn cho tiêu đề bài)
              </span>
            </div>
            <TiptapEditor value={content} onChange={setContent} />
            {fieldErrors.content ? (
              <p className="text-xs text-cms-danger">{fieldErrors.content}</p>
            ) : null}
          </section>
        </div>

        {/* Right: Category, Tags & SEO Panel */}
        <div className="space-y-5 xl:col-span-4">
          {/* Category & Tags */}
          <section className="rounded-lg border border-cms-border bg-cms-surface p-4">
            <h2 className="border-b border-cms-border pb-2.5 text-xs font-semibold uppercase tracking-wider text-cms-muted">
              Phân loại bài viết
            </h2>

            {/* Single Category */}
            <div className="mt-3.5">
              <label htmlFor="post-category" className="block text-xs font-medium text-cms-ink">
                Danh mục (chọn 1) <span className="text-cms-danger">*</span>
              </label>
              <select
                id="post-category"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1.5 w-full rounded-md border border-cms-border bg-cms-surface px-2.5 py-2 text-xs text-cms-ink focus:border-cms-accent focus:outline-none focus:ring-1 focus:ring-cms-accent"
              >
                <option value="">— Chọn danh mục —</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {fieldErrors.categoryId ? (
                <p className="mt-1 text-xs text-cms-danger">{fieldErrors.categoryId}</p>
              ) : null}
            </div>

            {/* Multiple Tags + Quick Inline Create */}
            <div className="mt-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-cms-ink">
                  Thẻ Tags{' '}
                  <span className="tabular-nums text-cms-muted">({tagIds.length} đã chọn)</span>
                </span>
              </div>

              <input
                type="search"
                value={tagFilter}
                onChange={(e) => setTagFilter(e.target.value)}
                placeholder="Lọc nhanh tag có sẵn..."
                className="mt-1.5 w-full rounded-md border border-cms-border bg-cms-sidebar px-2.5 py-1.5 text-xs text-cms-ink focus:border-cms-accent focus:bg-cms-surface focus:outline-none"
              />

              <div className="mt-2 flex max-h-40 flex-wrap gap-1.5 overflow-y-auto rounded-md border border-cms-border bg-cms-sidebar p-2">
                {filteredTags.length === 0 ? (
                  <p className="text-xs text-cms-soft">Không tìm thấy tag phù hợp.</p>
                ) : (
                  filteredTags.map((tag) => {
                    const selected = tagIds.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        onClick={() => handleToggleTag(tag.id)}
                        className={`rounded-md border px-2 py-0.5 text-xs font-medium transition ${
                          selected
                            ? 'border-cms-accent bg-cms-accent-soft text-cms-accent'
                            : 'border-cms-border bg-cms-surface text-cms-muted hover:border-cms-border-strong hover:text-cms-ink'
                        }`}
                      >
                        #{tag.name}
                      </button>
                    );
                  })
                )}
              </div>

              {/* Inline quick-create tag */}
              <form onSubmit={handleQuickCreateTag} className="mt-3">
                <label htmlFor="quick-new-tag" className="block text-[11px] font-medium text-cms-muted">
                  Tạo nhanh Tag mới ngay tại đây
                </label>
                <div className="mt-1 flex gap-1.5">
                  <input
                    id="quick-new-tag"
                    type="text"
                    value={newTagName}
                    onChange={(e) => setNewTagName(e.target.value)}
                    maxLength={100}
                    placeholder="VD: Hồ bơi riêng"
                    className="min-w-0 flex-1 rounded-md border border-cms-border bg-cms-surface px-2.5 py-1.5 text-xs text-cms-ink focus:border-cms-accent focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={creatingTag || !newTagName.trim()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-cms-border bg-cms-surface px-2.5 py-1.5 text-xs font-medium text-cms-ink hover:bg-cms-surface-hover disabled:opacity-50"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{creatingTag ? 'Đang thêm...' : 'Thêm'}</span>
                  </button>
                </div>
                {tagError ? <p className="mt-1 text-xs text-cms-danger">{tagError}</p> : null}
              </form>
            </div>
          </section>

          {/* SEO Panel */}
          <SeoPanel
            postId={postId}
            title={title}
            excerpt={excerpt}
            slug={slug}
            metaTitle={metaTitle}
            metaDescription={metaDescription}
            targetKeyword={targetKeyword}
            canonicalUrl={canonicalUrl}
            contentHtml={content}
            blogUrl={blogUrl}
            wasEverPublished={wasEverPublished}
            initialSlug={savedSlug}
            fieldErrors={fieldErrors}
            onSlugChange={(next) => {
              setSlugTouched(true);
              setSlug(next);
            }}
            onRegenerateSlug={() => {
              setSlugTouched(true);
              setSlug(slugifyVietnamese(title));
            }}
            onMetaTitleChange={setMetaTitle}
            onMetaDescriptionChange={setMetaDescription}
            onTargetKeywordChange={setTargetKeyword}
            onCanonicalUrlChange={setCanonicalUrl}
          />
        </div>
      </div>

      {/* Cover Image Modal */}
      <MediaPickerModal
        open={coverModalOpen}
        initialTab={coverModalTab}
        title="Chọn ảnh bìa (Cover / OG Image)"
        confirmLabel="Đặt làm ảnh bìa"
        onClose={() => setCoverModalOpen(false)}
        onSelect={handleCoverSelected}
      />

      {/* Delete Confirm Dialog */}
      <ConfirmDialog
        open={deleteDialogOpen}
        title="Xóa vĩnh viễn bài viết?"
        description={`Bạn chắc chắn muốn xóa vĩnh viễn bài "${title || 'Chưa đặt tên'}"? Hành động này không thể hoàn tác.`}
        confirmLabel="Xóa vĩnh viễn"
        destructive
        loading={deleting}
        onCancel={() => setDeleteDialogOpen(false)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
