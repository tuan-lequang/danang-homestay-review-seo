'use client';

import {
  SEO_LIMITS,
  buildPostPath,
  evaluateSeoMeta,
  slugifyVietnamese,
  type SeoLengthStatus,
} from '@danang/shared';
import type { DuplicateKeywordConflict } from '@danang/db';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  Globe,
  Info,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';

interface SeoPanelProps {
  postId?: string;
  title: string;
  excerpt: string;
  slug: string;
  metaTitle: string;
  metaDescription: string;
  targetKeyword: string;
  canonicalUrl: string;
  contentHtml: string;
  blogUrl: string;
  wasEverPublished: boolean;
  initialSlug?: string;
  fieldErrors?: Record<string, string>;
  onSlugChange: (value: string) => void;
  onRegenerateSlug: () => void;
  onMetaTitleChange: (value: string) => void;
  onMetaDescriptionChange: (value: string) => void;
  onTargetKeywordChange: (value: string) => void;
  onCanonicalUrlChange: (value: string) => void;
}

const SUGGESTED_KEYWORDS: readonly string[] = [
  'review homestay đà nẵng',
  'homestay đà nẵng gần biển',
  'homestay đà nẵng giá rẻ',
  'homestay gần biển mỹ khê đà nẵng',
  'homestay quận sơn trà đà nẵng',
  'homestay gần cầu rồng đà nẵng',
  'homestay đà nẵng cho cặp đôi',
  'homestay đà nẵng cho nhóm bạn',
  'homestay đà nẵng view biển đẹp',
  'review homestay gần biển mỹ khê dưới 500k',
  'homestay khu an thượng đà nẵng đi bộ ra biển',
  'homestay đà nẵng có bếp tự nấu cho gia đình',
  'homestay đà nẵng có bồn tắm chill cho 2 người',
  'homestay nguyên căn đà nẵng cho nhóm 8 10 người',
  'kinh nghiệm đặt homestay đà nẵng không bị hớ',
];

function getStatusBadge(status: SeoLengthStatus): {
  text: string;
  colorClass: string;
  barClass: string;
} {
  switch (status) {
    case 'optimal':
      return {
        text: 'Tối ưu',
        colorClass: 'text-cms-success',
        barClass: 'bg-cms-success-dot',
      };
    case 'too_short':
      return {
        text: 'Hơi ngắn',
        colorClass: 'text-cms-warning',
        barClass: 'bg-cms-warning-dot',
      };
    case 'too_long':
      return {
        text: 'Hơi dài',
        colorClass: 'text-cms-danger',
        barClass: 'bg-cms-danger',
      };
    case 'empty':
    default:
      return {
        text: 'Chưa nhập',
        colorClass: 'text-cms-soft',
        barClass: 'bg-zinc-300',
      };
  }
}

function countImagesMissingAlt(html: string): number {
  const imgTags = html.match(/<img\b[^>]*>/gi) ?? [];
  let missing = 0;
  for (const tag of imgTags) {
    const altMatch = tag.match(/\balt\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    const altValue = (altMatch?.[1] ?? altMatch?.[2] ?? '').trim();
    if (!altValue) {
      missing += 1;
    }
  }
  return missing;
}

function formatSerpHost(blogUrl: string): string {
  try {
    const parsed = new URL(blogUrl);
    return parsed.host;
  } catch {
    return blogUrl.replace(/^https?:\/\//, '');
  }
}

export function SeoPanel({
  postId,
  title,
  excerpt,
  slug,
  metaTitle,
  metaDescription,
  targetKeyword,
  canonicalUrl,
  contentHtml,
  blogUrl,
  wasEverPublished,
  initialSlug,
  fieldErrors = {},
  onSlugChange,
  onRegenerateSlug,
  onMetaTitleChange,
  onMetaDescriptionChange,
  onTargetKeywordChange,
  onCanonicalUrlChange,
}: SeoPanelProps) {
  const [conflicts, setConflicts] = useState<DuplicateKeywordConflict[]>([]);
  const [checkingKeyword, setCheckingKeyword] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(Boolean(canonicalUrl));

  const evaluation = useMemo(
    () =>
      evaluateSeoMeta({
        metaTitle,
        metaDescription,
        slug,
        targetKeyword,
      }),
    [metaTitle, metaDescription, slug, targetKeyword],
  );

  const missingInlineAltCount = useMemo(() => countImagesMissingAlt(contentHtml), [contentHtml]);

  useEffect(() => {
    const trimmed = targetKeyword.trim();
    if (!trimmed) {
      setConflicts([]);
      setCheckingKeyword(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setCheckingKeyword(true);
      try {
        const params = new URLSearchParams({ keyword: trimmed });
        if (postId) {
          params.set('excludePostId', postId);
        }
        const res = await fetch(`/api/posts/check-keyword?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as { conflicts?: DuplicateKeywordConflict[] };
        setConflicts(data.conflicts ?? []);
      } catch {
        // Ignore abort / transient errors on soft check
      } finally {
        setCheckingKeyword(false);
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [targetKeyword, postId]);

  const titleStatus = getStatusBadge(evaluation.metaTitle.status);
  const descStatus = getStatusBadge(evaluation.metaDescription.status);

  const titleProgress = Math.min(
    100,
    Math.round((evaluation.metaTitle.length / SEO_LIMITS.META_TITLE_MAX_RECOMMENDED) * 100),
  );
  const descProgress = Math.min(
    100,
    Math.round((evaluation.metaDescription.length / SEO_LIMITS.META_DESCRIPTION_MAX_RECOMMENDED) * 100),
  );

  const effectiveSlug = slug.trim() || slugifyVietnamese(title) || 'duong-dan-bai-viet';
  const publicPath = buildPostPath(effectiveSlug);
  const serpHost = formatSerpHost(blogUrl);
  const serpTitle = (metaTitle.trim() || title.trim() || 'Tiêu đề SEO sẽ hiển thị tại đây').slice(
    0,
    68,
  );
  const serpDescription = (
    metaDescription.trim() ||
    excerpt.trim() ||
    'Mô tả ngắn (Meta Description) chuẩn 140–160 ký tự giúp tăng tỷ lệ click từ Google Search.'
  ).slice(0, 168);

  const slugChangedAfterPublish =
    wasEverPublished &&
    Boolean(initialSlug) &&
    slug.trim().length > 0 &&
    slug.trim() !== initialSlug;

  return (
    <section className="rounded-lg border border-cms-border bg-cms-surface p-4">
      <div className="flex items-center justify-between gap-2 border-b border-cms-border pb-2.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-cms-muted">
          Cấu hình SEO &amp; SERP Preview
        </h2>
        <Globe className="h-3.5 w-3.5 text-cms-accent" aria-hidden="true" />
      </div>

      <div className="mt-3.5 space-y-4">
        {/* URL Slug */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="post-slug" className="text-xs font-medium text-cms-ink">
              URL Slug <span className="text-cms-danger">*</span>
            </label>
            <button
              type="button"
              onClick={onRegenerateSlug}
              className="text-[11px] font-medium text-cms-accent hover:underline"
            >
              Tạo từ tiêu đề
            </button>
          </div>
          <div className="mt-1.5 flex overflow-hidden rounded-md border border-cms-border bg-cms-surface focus-within:border-cms-accent focus-within:ring-1 focus-within:ring-cms-accent">
            <span className="flex items-center border-r border-cms-border bg-cms-sidebar px-2 font-mono text-[11px] text-cms-muted">
              /bai-viet/
            </span>
            <input
              id="post-slug"
              type="text"
              value={slug}
              onChange={(e) => onSlugChange(e.target.value)}
              placeholder="review-homestay-my-khe-da-nang"
              className="min-w-0 flex-1 px-2.5 py-1.5 font-mono text-xs text-cms-ink focus:outline-none"
            />
          </div>
          {fieldErrors.slug ? (
            <p className="mt-1 text-xs text-cms-danger">{fieldErrors.slug}</p>
          ) : null}
          {slugChangedAfterPublish ? (
            <div className="mt-2 flex items-start gap-2 rounded-md border border-cms-accent-border bg-cms-accent-soft p-2.5 text-[11px] text-cms-accent">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                Đổi URL của bài đã xuất bản sẽ tự động tạo <strong>301 Redirect</strong> từ{' '}
                <code className="font-mono">/bai-viet/{initialSlug}</code> sang{' '}
                <code className="font-mono">{publicPath}</code>.
              </span>
            </div>
          ) : null}
        </div>

        {/* Target Keyword */}
        <div>
          <label htmlFor="post-target-keyword" className="block text-xs font-medium text-cms-ink">
            Từ khóa mục tiêu (<code className="font-mono font-normal">target_keyword</code>)
          </label>
          <input
            id="post-target-keyword"
            type="text"
            list="danang-target-keywords"
            value={targetKeyword}
            onChange={(e) => onTargetKeywordChange(e.target.value)}
            maxLength={160}
            placeholder="VD: homestay gần biển mỹ khê đà nẵng"
            className="mt-1.5 w-full rounded-md border border-cms-border bg-cms-surface px-2.5 py-1.5 text-xs text-cms-ink focus:border-cms-accent focus:outline-none focus:ring-1 focus:ring-cms-accent"
          />
          <datalist id="danang-target-keywords">
            {SUGGESTED_KEYWORDS.map((kw) => (
              <option key={kw} value={kw} />
            ))}
          </datalist>

          {checkingKeyword ? (
            <p className="mt-1 text-[11px] text-cms-soft">Đang kiểm tra trùng từ khóa...</p>
          ) : null}

          {conflicts.length > 0 ? (
            <div
              role="status"
              className="mt-2 rounded-md border border-amber-200 bg-cms-warning-soft p-2.5 text-xs text-cms-warning"
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="font-semibold">Cảnh báo trùng từ khóa (Keyword Cannibalization)</p>
                  <p className="mt-0.5 leading-relaxed">
                    Từ khóa này đã gắn cho bài viết đã xuất bản khác:
                  </p>
                  <ul className="mt-1 space-y-0.5">
                    {conflicts.map((item) => (
                      <li key={item.id}>
                        <Link
                          href={`/posts/${item.id}`}
                          target="_blank"
                          className="font-medium underline hover:text-amber-900"
                        >
                          {item.title} ({buildPostPath(item.slug)})
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ) : null}

          {targetKeyword.trim().length > 0 ? (
            <div className="mt-2 grid grid-cols-1 gap-1 rounded-md border border-cms-border bg-cms-sidebar p-2.5 text-[11px]">
              <KeywordChecklistItem
                checked={Boolean(evaluation.keywordInMetaTitle)}
                label="Từ khóa xuất hiện trong Meta Title"
              />
              <KeywordChecklistItem
                checked={Boolean(evaluation.keywordInMetaDescription)}
                label="Từ khóa xuất hiện trong Meta Description"
              />
              <KeywordChecklistItem
                checked={Boolean(evaluation.keywordInSlug)}
                label="Từ khóa xuất hiện trong URL Slug"
              />
            </div>
          ) : null}
        </div>

        {/* Meta Title */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="post-meta-title" className="text-xs font-medium text-cms-ink">
              Meta Title <span className="text-cms-danger">*</span>
            </label>
            <button
              type="button"
              onClick={() =>
                onMetaTitleChange(title.trim().slice(0, SEO_LIMITS.META_TITLE_MAX_HARD))
              }
              className="inline-flex items-center gap-1 text-[11px] font-medium text-cms-accent hover:underline"
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>Lấy từ tiêu đề</span>
            </button>
          </div>
          <input
            id="post-meta-title"
            type="text"
            value={metaTitle}
            onChange={(e) => onMetaTitleChange(e.target.value)}
            maxLength={SEO_LIMITS.META_TITLE_MAX_HARD}
            placeholder="Khuyến nghị 50–60 ký tự, có chứa từ khóa chính"
            className="mt-1.5 w-full rounded-md border border-cms-border bg-cms-surface px-2.5 py-1.5 text-xs text-cms-ink focus:border-cms-accent focus:outline-none focus:ring-1 focus:ring-cms-accent"
          />
          <div className="mt-1 flex items-center justify-between text-[11px]">
            <span className={`tabular-nums ${titleStatus.colorClass}`}>
              {evaluation.metaTitle.length} ký tự · {titleStatus.text} (50–60)
            </span>
          </div>
          <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-cms-surface-hover">
            <div
              className={`h-full transition-all ${titleStatus.barClass}`}
              style={{ width: `${titleProgress}%` }}
            />
          </div>
          {fieldErrors.metaTitle ? (
            <p className="mt-1 text-xs text-cms-danger">{fieldErrors.metaTitle}</p>
          ) : null}
        </div>

        {/* Meta Description */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="post-meta-description" className="text-xs font-medium text-cms-ink">
              Meta Description <span className="text-cms-danger">*</span>
            </label>
            <button
              type="button"
              onClick={() =>
                onMetaDescriptionChange(
                  excerpt.trim().slice(0, SEO_LIMITS.META_DESCRIPTION_MAX_HARD),
                )
              }
              className="inline-flex items-center gap-1 text-[11px] font-medium text-cms-accent hover:underline"
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>Lấy từ mô tả ngắn</span>
            </button>
          </div>
          <textarea
            id="post-meta-description"
            rows={3}
            value={metaDescription}
            onChange={(e) => onMetaDescriptionChange(e.target.value)}
            maxLength={SEO_LIMITS.META_DESCRIPTION_MAX_HARD}
            placeholder="Khuyến nghị 140–160 ký tự, tóm tắt giá trị bài review để thu hút click..."
            className="mt-1.5 w-full rounded-md border border-cms-border bg-cms-surface px-2.5 py-1.5 text-xs text-cms-ink focus:border-cms-accent focus:outline-none focus:ring-1 focus:ring-cms-accent"
          />
          <div className="mt-1 flex items-center justify-between text-[11px]">
            <span className={`tabular-nums ${descStatus.colorClass}`}>
              {evaluation.metaDescription.length} ký tự · {descStatus.text} (140–160)
            </span>
          </div>
          <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-cms-surface-hover">
            <div
              className={`h-full transition-all ${descStatus.barClass}`}
              style={{ width: `${descProgress}%` }}
            />
          </div>
          {fieldErrors.metaDescription ? (
            <p className="mt-1 text-xs text-cms-danger">{fieldErrors.metaDescription}</p>
          ) : null}
        </div>

        {missingInlineAltCount > 0 ? (
          <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-cms-warning-soft p-2.5 text-[11px] text-cms-warning">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">
              Phát hiện {missingInlineAltCount} ảnh trong nội dung chưa có thuộc tính{' '}
              <code className="font-mono">alt</code>.
            </span>
          </div>
        ) : null}

        {/* Google SERP Preview */}
        <div className="rounded-md border border-cms-border bg-cms-sidebar p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-cms-soft">
            Google SERP Preview
          </p>
          <div className="mt-2 rounded-md border border-cms-border bg-white p-3">
            <p className="truncate text-xs text-[#202124]">
              {serpHost}
              <span className="text-[#4d5156]">{publicPath}</span>
            </p>
            <p className="mt-1 line-clamp-2 text-[16px] font-medium leading-snug text-[#1a0dab]">
              {serpTitle}
            </p>
            <p className="mt-1 line-clamp-3 text-[12.5px] leading-relaxed text-[#4d5156]">
              {serpDescription}
            </p>
          </div>
        </div>

        {/* Advanced Canonical URL */}
        <div className="border-t border-cms-border pt-2.5">
          <button
            type="button"
            onClick={() => setShowAdvanced((prev) => !prev)}
            className="flex w-full items-center justify-between text-xs font-medium text-cms-muted hover:text-cms-ink"
          >
            <span>Tùy chọn nâng cao (Canonical URL)</span>
            {showAdvanced ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
          {showAdvanced ? (
            <div className="mt-2">
              <label htmlFor="post-canonical-url" className="block text-[11px] font-medium text-cms-ink">
                Canonical URL (để trống để tự sinh theo Blog)
              </label>
              <input
                id="post-canonical-url"
                type="url"
                value={canonicalUrl}
                onChange={(e) => onCanonicalUrlChange(e.target.value)}
                placeholder={`${blogUrl}${publicPath}`}
                className="mt-1 w-full rounded-md border border-cms-border bg-cms-surface px-2.5 py-1.5 text-xs text-cms-ink focus:border-cms-accent focus:outline-none"
              />
              {fieldErrors.canonicalUrl ? (
                <p className="mt-1 text-xs text-cms-danger">{fieldErrors.canonicalUrl}</p>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

function KeywordChecklistItem({ checked, label }: { checked: boolean; label: string }) {
  return (
    <div className="flex items-center gap-2">
      {checked ? (
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-cms-success" aria-hidden="true" />
      ) : (
        <Circle className="h-3.5 w-3.5 shrink-0 text-cms-soft" aria-hidden="true" />
      )}
      <span className={checked ? 'text-cms-ink' : 'text-cms-muted'}>{label}</span>
    </div>
  );
}
