import type { Database, PublishedPostDetail } from '@danang/db';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const {
  findRedirectByPathMock,
  getAllCategoriesMock,
  getPublishedPostsForSitemapMock,
  getDbMock,
} = vi.hoisted(() => ({
  findRedirectByPathMock: vi.fn(),
  getAllCategoriesMock: vi.fn(),
  getPublishedPostsForSitemapMock: vi.fn(),
  getDbMock: vi.fn(() => ({}) as Database),
}));

vi.mock('@danang/db', async () => {
  const actual = await vi.importActual<typeof import('@danang/db')>('@danang/db');
  return {
    ...actual,
    findRedirectByPath: findRedirectByPathMock,
    getAllCategories: getAllCategoriesMock,
    getPublishedPostsForSitemap: getPublishedPostsForSitemapMock,
    getDb: getDbMock,
  };
});

import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import { resolveSafeRedirectTarget } from '@/lib/redirects';
import {
  buildArticleJsonLd,
  buildCategoryMetadata,
  buildHomeMetadata,
  buildPostBreadcrumbJsonLd,
  buildPostMetadata,
  resolveCanonicalPostUrl,
  serializeJsonLd,
} from '@/lib/seo';
import {
  DEFAULT_CATEGORIES,
  getCategoryNavLabel,
  getGaMeasurementId,
  getGscVerification,
} from '@/lib/site-config';

function createSamplePost(overrides: Partial<PublishedPostDetail> = {}): PublishedPostDetail {
  return {
    id: 'post-1',
    title: 'Homestay Gần Biển Mỹ Khê Đà Nẵng: 8 Địa Chỉ Sạch Đẹp',
    slug: 'homestay-gan-bien-my-khe-da-nang',
    excerpt: 'Trải nghiệm thực tế 8 homestay sát bãi biển Mỹ Khê.',
    content: '<h2>Giới thiệu</h2><p>Nội dung chi tiết.</p>',
    coverImageUrl: 'https://res.cloudinary.com/demo/image/upload/my-khe.jpg',
    coverImageAlt: 'Phòng homestay gần biển Mỹ Khê',
    metaTitle: 'Homestay Gần Biển Mỹ Khê Đà Nẵng: 8 Địa Chỉ Sạch Đẹp 2026',
    metaDescription:
      'Review 8 homestay gần biển Mỹ Khê Đà Nẵng có vị trí sát đường Võ Nguyên Giáp, dễ đi bộ tắm biển sáng sớm cùng bảng giá mới nhất.',
    targetKeyword: 'homestay gần biển mỹ khê đà nẵng',
    canonicalUrl: 'http://localhost:3000/bai-viet/homestay-gan-bien-my-khe-da-nang',
    publishedAt: new Date('2026-12-10T08:00:00.000Z'),
    updatedAt: new Date('2026-12-15T10:30:00.000Z'),
    category: {
      id: 'cat-1',
      name: 'Review theo khu vực',
      slug: 'review-khu-vuc',
    },
    author: {
      id: 'author-1',
      name: 'Minh Anh',
    },
    tags: [
      { id: 'tag-1', name: 'Mỹ Khê', slug: 'my-khe' },
      { id: 'tag-2', name: 'Gần biển', slug: 'gan-bien' },
    ],
    ...overrides,
  };
}

describe('resolveSafeRedirectTarget', () => {
  const fakeDb = {} as Database;

  beforeEach(() => {
    findRedirectByPathMock.mockReset();
  });

  it('resolves a valid 301 redirect record from redirects table', async () => {
    findRedirectByPathMock.mockResolvedValue({
      id: 'r-1',
      fromPath: '/bai-viet/slug-cu',
      toPath: '/bai-viet/slug-moi',
      statusCode: 301,
      postId: 'post-1',
      createdAt: new Date(),
    });

    const result = await resolveSafeRedirectTarget(fakeDb, '/bai-viet/slug-cu/');

    expect(findRedirectByPathMock).toHaveBeenCalledWith(fakeDb, '/bai-viet/slug-cu');
    expect(result).toEqual({
      toPath: '/bai-viet/slug-moi',
      statusCode: 301,
    });
  });

  it('blocks open redirect targets and self-redirect loops', async () => {
    findRedirectByPathMock.mockResolvedValueOnce({
      fromPath: '/bai-viet/old',
      toPath: 'https://evil.example/phish',
      statusCode: 301,
    });
    expect(await resolveSafeRedirectTarget(fakeDb, '/bai-viet/old')).toBeNull();

    findRedirectByPathMock.mockResolvedValueOnce({
      fromPath: '/bai-viet/old',
      toPath: '//evil.example/phish',
      statusCode: 301,
    });
    expect(await resolveSafeRedirectTarget(fakeDb, '/bai-viet/old')).toBeNull();

    findRedirectByPathMock.mockResolvedValueOnce({
      fromPath: '/bai-viet/same',
      toPath: '/bai-viet/same',
      statusCode: 301,
    });
    expect(await resolveSafeRedirectTarget(fakeDb, '/bai-viet/same')).toBeNull();
  });

  it('returns null when no redirect exists', async () => {
    findRedirectByPathMock.mockResolvedValue(null);
    expect(await resolveSafeRedirectTarget(fakeDb, '/bai-viet/missing')).toBeNull();
  });
});

describe('SEO metadata, JSON-LD, and optional marketing env', () => {
  it('replaces stale localhost canonical URL when running on production siteUrl', () => {
    const post = createSamplePost();
    expect(resolveCanonicalPostUrl(post, 'https://reviewhomestaydanang.vn')).toBe(
      'https://reviewhomestaydanang.vn/bai-viet/homestay-gan-bien-my-khe-da-nang',
    );
  });

  it('builds complete post metadata with Open Graph, Twitter Card, and author name only', () => {
    const post = createSamplePost();
    const metadata = buildPostMetadata({
      post,
      siteUrl: 'https://reviewhomestaydanang.vn',
    });

    expect(metadata.alternates?.canonical).toBe(
      'https://reviewhomestaydanang.vn/bai-viet/homestay-gan-bien-my-khe-da-nang',
    );
    expect(metadata.openGraph).toMatchObject({
      type: 'article',
      locale: 'vi_VN',
      authors: ['Minh Anh'],
      section: 'Review theo khu vực',
    });
    expect(metadata.twitter).toMatchObject({
      card: 'summary_large_image',
      images: ['https://res.cloudinary.com/demo/image/upload/my-khe.jpg'],
    });
  });

  it('marks paginated and tag-filtered pages as noindex, follow to avoid duplicate indexing', () => {
    const homePage2 = buildHomeMetadata({
      siteUrl: 'https://reviewhomestaydanang.vn',
      page: 2,
    });
    expect(homePage2.robots).toEqual({ index: false, follow: true });
    expect(homePage2.alternates?.canonical).toBe('https://reviewhomestaydanang.vn/?page=2');

    const homeTagged = buildHomeMetadata({
      siteUrl: 'https://reviewhomestaydanang.vn',
      page: 1,
      activeTagName: 'Mỹ Khê',
    });
    expect(homeTagged.robots).toEqual({ index: false, follow: true });
    expect(homeTagged.alternates?.canonical).toBe('https://reviewhomestaydanang.vn/');

    const category = DEFAULT_CATEGORIES[0]!;
    const catPage1 = buildCategoryMetadata({
      category,
      siteUrl: 'https://reviewhomestaydanang.vn',
      page: 1,
    });
    expect(catPage1.robots).toBeUndefined();
    expect(catPage1.alternates?.canonical).toBe(
      'https://reviewhomestaydanang.vn/danh-muc/review-khu-vuc',
    );

    const catPage2 = buildCategoryMetadata({
      category,
      siteUrl: 'https://reviewhomestaydanang.vn',
      page: 2,
    });
    expect(catPage2.robots).toEqual({ index: false, follow: true });
  });

  it('builds Article and BreadcrumbList JSON-LD and escapes script tags safely', () => {
    const post = createSamplePost({
      title: 'Review </script><script>alert(1)</script> Homestay Mỹ Khê',
    });
    const siteUrl = 'https://reviewhomestaydanang.vn';

    const articleLd = buildArticleJsonLd(post, siteUrl);
    expect(articleLd['@type']).toBe('Article');
    expect(articleLd.author).toEqual({ '@type': 'Person', name: 'Minh Anh' });
    expect(JSON.stringify(articleLd)).not.toContain('email');

    const breadcrumbLd = buildPostBreadcrumbJsonLd(post, siteUrl);
    expect(breadcrumbLd.itemListElement).toEqual([
      { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: `${siteUrl}/` },
      {
        '@type': 'ListItem',
        position: 2,
        name: 'Review theo khu vực',
        item: `${siteUrl}/danh-muc/review-khu-vuc`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: post.title,
        item: `${siteUrl}/bai-viet/homestay-gan-bien-my-khe-da-nang`,
      },
    ]);

    const serialized = serializeJsonLd(articleLd);
    expect(serialized).not.toContain('</script>');
    expect(serialized).toContain('\\u003c/script\\u003e');
  });

  it('validates optional GSC verification and GA4 measurement ID env helpers', () => {
    expect(getGscVerification({})).toBeUndefined();
    expect(
      getGscVerification({
        NEXT_PUBLIC_GSC_VERIFICATION: 'gsc-token-abc',
      }),
    ).toBe('gsc-token-abc');

    expect(getGaMeasurementId({})).toBeUndefined();
    expect(
      getGaMeasurementId({
        NEXT_PUBLIC_GA_ID: 'G-ABCD1234EF',
      }),
    ).toBe('G-ABCD1234EF');
    expect(
      getGaMeasurementId({
        NEXT_PUBLIC_GA_ID: 'javascript:alert(1)',
      }),
    ).toBeUndefined();
  });

  it('maps the 4 core category slugs to compact topbar navigation labels with fallback', () => {
    expect(getCategoryNavLabel('review-khu-vuc', 'Review theo khu vực')).toBe('Khu vực');
    expect(getCategoryNavLabel('theo-nhu-cau', 'Homestay theo nhu cầu')).toBe('Theo nhu cầu');
    expect(getCategoryNavLabel('gia-re-view-dep', 'Giá rẻ & View biển')).toBe('Giá rẻ & View');
    expect(getCategoryNavLabel('cam-nang-review', 'Tổng hợp & Kinh nghiệm')).toBe('Cẩm nang');
    expect(getCategoryNavLabel('custom-category', 'Chuyên mục mới')).toBe('Chuyên mục mới');
  });
});

describe('sitemap.ts and robots.ts', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://reviewhomestaydanang.vn');
    vi.stubEnv('DATABASE_URL', 'postgresql://example:example@localhost:5432/test');
    getAllCategoriesMock.mockReset();
    getPublishedPostsForSitemapMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('generates sitemap entries for homepage, 4 categories, and published posts', async () => {
    getAllCategoriesMock.mockResolvedValue(
      DEFAULT_CATEGORIES.map((item, idx) => ({
        id: `cat-${idx}`,
        ...item,
        createdAt: new Date(),
        updatedAt: new Date(),
      })),
    );
    getPublishedPostsForSitemapMock.mockResolvedValue([
      {
        slug: 'review-homestay-da-nang',
        publishedAt: new Date('2026-12-01T08:00:00.000Z'),
        updatedAt: new Date('2026-12-20T08:00:00.000Z'),
      },
    ]);

    const entries = await sitemap();
    const urls = entries.map((entry) => entry.url);

    expect(urls).toEqual([
      'https://reviewhomestaydanang.vn/',
      'https://reviewhomestaydanang.vn/danh-muc/review-khu-vuc',
      'https://reviewhomestaydanang.vn/danh-muc/theo-nhu-cau',
      'https://reviewhomestaydanang.vn/danh-muc/gia-re-view-dep',
      'https://reviewhomestaydanang.vn/danh-muc/cam-nang-review',
      'https://reviewhomestaydanang.vn/bai-viet/review-homestay-da-nang',
    ]);
  });

  it('generates robots.txt disallowing /api/ and pointing to sitemap.xml', () => {
    const config = robots();
    expect(config.sitemap).toBe('https://reviewhomestaydanang.vn/sitemap.xml');
    expect(config.rules).toEqual([
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/', '/_next/'],
      },
    ]);
  });
});
