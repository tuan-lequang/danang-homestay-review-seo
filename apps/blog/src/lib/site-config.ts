export interface NavCategoryItem {
  slug: string;
  name: string;
  description: string | null;
}

export const SITE_NAME = 'Review Homestay Đà Nẵng';
export const SITE_WORDMARK = 'Đà Nẵng Homestay';
export const SITE_TAGLINE = 'Cẩm nang trải nghiệm & đánh giá homestay Đà Nẵng thực tế';
export const SITE_DESCRIPTION =
  'Review homestay Đà Nẵng chi tiết theo khu vực Mỹ Khê, An Thượng, Sơn Trà, Hải Châu cùng bảng giá thực tế, ưu nhược điểm và kinh nghiệm đặt phòng.';

export const POSTS_PER_PAGE = 9;

export const CATEGORY_SLUG_ORDER = [
  'review-khu-vuc',
  'theo-nhu-cau',
  'gia-re-view-dep',
  'cam-nang-review',
] as const;

export const CATEGORY_NAV_LABELS: Readonly<Record<string, string>> = {
  'review-khu-vuc': 'Khu vực',
  'theo-nhu-cau': 'Theo nhu cầu',
  'gia-re-view-dep': 'Giá rẻ & View',
  'cam-nang-review': 'Cẩm nang',
};

export function getCategoryNavLabel(slug: string, fallbackName: string): string {
  return CATEGORY_NAV_LABELS[slug] ?? fallbackName;
}

export const DEFAULT_CATEGORIES: readonly NavCategoryItem[] = [
  {
    slug: 'review-khu-vuc',
    name: 'Review theo khu vực',
    description:
      'Tổng hợp và đánh giá homestay theo từng khu vực nổi bật tại Đà Nẵng (Mỹ Khê, An Thượng, Sơn Trà, Hải Châu).',
  },
  {
    slug: 'theo-nhu-cau',
    name: 'Homestay theo nhu cầu',
    description:
      'Gợi ý homestay phù hợp cho cặp đôi, nhóm bạn đông người và gia đình tự nấu ăn.',
  },
  {
    slug: 'gia-re-view-dep',
    name: 'Giá rẻ & View biển',
    description:
      'Chọn lọc homestay gần biển, view đẹp và các lựa chọn tiết kiệm chi phí dưới 500k.',
  },
  {
    slug: 'cam-nang-review',
    name: 'Tổng hợp & Kinh nghiệm',
    description:
      'Danh sách tổng hợp homestay nổi bật và kinh nghiệm đặt phòng thực tế tại Đà Nẵng.',
  },
];

const GA4_ID_REGEX = /^G-[A-Z0-9]+$/i;

export function getSiteUrl(env: Record<string, string | undefined> = process.env): string {
  const raw = env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw) {
    return 'http://localhost:3000';
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.origin + parsed.pathname.replace(/\/+$/, '');
    }
  } catch {
    // Fallback to localhost if NEXT_PUBLIC_SITE_URL is malformed.
  }
  return 'http://localhost:3000';
}

export function getGscVerification(
  env: Record<string, string | undefined> = process.env,
): string | undefined {
  const token = env.NEXT_PUBLIC_GSC_VERIFICATION?.trim();
  return token && token.length > 0 ? token : undefined;
}

export function getGaMeasurementId(
  env: Record<string, string | undefined> = process.env,
): string | undefined {
  const id = env.NEXT_PUBLIC_GA_ID?.trim();
  if (!id || !GA4_ID_REGEX.test(id)) {
    return undefined;
  }
  return id;
}

export function buildCategoryPath(slug: string): string {
  const normalizedSlug = slug.trim().replace(/^\/+/, '');
  return `/danh-muc/${normalizedSlug}`;
}

export function buildCanonicalCategoryUrl(siteUrl: string, slug: string): string {
  const normalizedBase = siteUrl.trim().replace(/\/+$/, '');
  return `${normalizedBase}${buildCategoryPath(slug)}`;
}

export function isOptimizableImageUrl(
  rawUrl: string,
  env: Record<string, string | undefined> = process.env,
): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return false;
  }
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return false;
    }
    const allowedHosts = new Set(['res.cloudinary.com', 'images.unsplash.com']);
    const customHost = env.NEXT_PUBLIC_MEDIA_HOSTNAME?.trim().toLowerCase();
    if (customHost) {
      allowedHosts.add(customHost);
    }
    return allowedHosts.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}
