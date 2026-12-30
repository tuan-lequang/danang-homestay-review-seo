import {
  revalidatePayloadSchema,
  type PostStatus,
  type RevalidatePayload,
} from '@danang/shared';
import { getRevalidateConfig } from './env';
import { safeLogWarn } from './http';

export interface RevalidationResult {
  triggered: boolean;
  ok: boolean;
  warning: string | null;
  statusCode?: number;
}

export interface TriggerRevalidateOptions {
  fetchImpl?: typeof fetch;
  blogUrl?: string;
  secret?: string;
  timeoutMs?: number;
}

const DEFAULT_REVALIDATE_WARNING =
  'Bài viết đã được lưu vào cơ sở dữ liệu nhưng đồng bộ cache sang Blog tạm thời thất bại. Bạn có thể bấm "Thử đồng bộ lại" sau ít phút.';

export async function triggerBlogRevalidate(
  payload: RevalidatePayload,
  options: TriggerRevalidateOptions = {},
): Promise<RevalidationResult> {
  const parsed = revalidatePayloadSchema.safeParse(payload);
  if (!parsed.success) {
    safeLogWarn('revalidate', 'Invalid revalidate payload skipped.');
    return {
      triggered: false,
      ok: false,
      warning: 'Không thể đồng bộ cache sang Blog vì slug bài viết chưa hợp lệ.',
    };
  }

  const config = getRevalidateConfig();
  const blogUrl = (options.blogUrl ?? config.blogUrl).replace(/\/+$/, '');
  const secret = (options.secret ?? config.secret).trim();

  if (!blogUrl || !secret) {
    safeLogWarn(
      'revalidate',
      'Missing BLOG_URL or REVALIDATE_SECRET; skipping automatic cache revalidation.',
    );
    return {
      triggered: false,
      ok: false,
      warning:
        'Bài viết đã lưu thành công nhưng biến môi trường BLOG_URL hoặc REVALIDATE_SECRET chưa được cấu hình để làm mới cache Blog.',
    };
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  const timeoutMs = options.timeoutMs ?? 5_000;
  const endpoint = `${blogUrl}/api/revalidate`;

  try {
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-revalidate-secret': secret,
      },
      body: JSON.stringify(parsed.data),
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (!response.ok) {
      safeLogWarn(
        'revalidate',
        `Blog revalidate webhook returned HTTP ${response.status} for slug="${parsed.data.slug}".`,
      );
      return {
        triggered: true,
        ok: false,
        statusCode: response.status,
        warning: DEFAULT_REVALIDATE_WARNING,
      };
    }

    return {
      triggered: true,
      ok: true,
      statusCode: response.status,
      warning: null,
    };
  } catch (error: unknown) {
    const reason = error instanceof Error ? error.message : 'Network error';
    safeLogWarn(
      'revalidate',
      `Blog revalidate webhook failed for slug="${parsed.data.slug}": ${reason}`,
    );
    return {
      triggered: true,
      ok: false,
      warning: DEFAULT_REVALIDATE_WARNING,
    };
  }
}

export interface RevalidatePostChangeParams {
  previousStatus?: PostStatus | null;
  nextStatus?: PostStatus | null;
  wasEverPublished?: boolean;
  slug: string;
  oldSlug?: string | null;
  categorySlug?: string | null;
  oldCategorySlug?: string | null;
  deleted?: boolean;
}

export async function revalidatePostChange(
  params: RevalidatePostChangeParams,
  options: TriggerRevalidateOptions = {},
): Promise<RevalidationResult> {
  const shouldTrigger =
    params.previousStatus === 'PUBLISHED' ||
    params.nextStatus === 'PUBLISHED' ||
    (params.deleted === true && params.wasEverPublished === true);

  if (!shouldTrigger) {
    return { triggered: false, ok: true, warning: null };
  }

  const primaryPayload: RevalidatePayload = {
    slug: params.slug,
    ...(params.oldSlug && params.oldSlug !== params.slug ? { oldSlug: params.oldSlug } : {}),
    ...(params.categorySlug ? { categorySlug: params.categorySlug } : {}),
  };

  const primaryResult = await triggerBlogRevalidate(primaryPayload, options);

  // If a published post switched categories, also revalidate the previous category listing.
  if (
    primaryResult.ok &&
    params.oldCategorySlug &&
    params.oldCategorySlug !== params.categorySlug
  ) {
    const secondaryResult = await triggerBlogRevalidate(
      {
        slug: params.slug,
        categorySlug: params.oldCategorySlug,
      },
      options,
    );
    if (!secondaryResult.ok) {
      return secondaryResult;
    }
  }

  return primaryResult;
}
