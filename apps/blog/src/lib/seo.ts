import type { PublishedPostDetail } from '@danang/db';
import { buildCanonicalPostUrl } from '@danang/shared';
import type { Metadata } from 'next';
import {
  buildCanonicalCategoryUrl,
  SITE_DESCRIPTION,
  SITE_NAME,
  type NavCategoryItem,
} from './site-config';

function isLocalhostUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  } catch {
    return false;
  }
}

function isValidHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function resolveCanonicalPostUrl(
  post: { slug: string; canonicalUrl?: string | null },
  siteUrl: string,
): string {
  const defaultCanonical = buildCanonicalPostUrl(siteUrl, post.slug);
  const customCanonical = post.canonicalUrl?.trim();

  if (!customCanonical || !isValidHttpUrl(customCanonical)) {
    return defaultCanonical;
  }

  // Prevent stale localhost canonical URLs from local seed data leaking into production SEO tags.
  if (!isLocalhostUrl(siteUrl) && isLocalhostUrl(customCanonical)) {
    return defaultCanonical;
  }

  return customCanonical;
}

export function buildHomeMetadata(options: {
  siteUrl: string;
  page: number;
  activeTagName?: string | null;
}): Metadata {
  const { siteUrl, page, activeTagName } = options;
  const isFilteredByTag = Boolean(activeTagName);
  const isPaginated = page > 1;

  let title = `${SITE_NAME} — Cẩm nang review chỗ ở thực tế 2026`;
  if (isFilteredByTag && activeTagName) {
    title = `Chủ đề ${activeTagName} — ${SITE_NAME}`;
  } else if (isPaginated) {
    title = `Trang ${page} — ${SITE_NAME}`;
  }

  const canonical = isFilteredByTag
    ? `${siteUrl}/`
    : isPaginated
      ? `${siteUrl}/?page=${page}`
      : `${siteUrl}/`;

  return {
    title: { absolute: title },
    description: SITE_DESCRIPTION,
    alternates: {
      canonical,
    },
    ...(isFilteredByTag || isPaginated
      ? {
          robots: {
            index: false,
            follow: true,
          },
        }
      : {}),
    openGraph: {
      type: 'website',
      locale: 'vi_VN',
      url: canonical,
      siteName: SITE_NAME,
      title,
      description: SITE_DESCRIPTION,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description: SITE_DESCRIPTION,
    },
  };
}

export function buildCategoryMetadata(options: {
  category: NavCategoryItem;
  siteUrl: string;
  page: number;
}): Metadata {
  const { category, siteUrl, page } = options;
  const isPaginated = page > 1;
  const baseCanonical = buildCanonicalCategoryUrl(siteUrl, category.slug);
  const canonical = isPaginated ? `${baseCanonical}?page=${page}` : baseCanonical;

  const title = isPaginated
    ? `${category.name} (Trang ${page}) — ${SITE_NAME}`
    : `${category.name} — ${SITE_NAME}`;
  const description =
    category.description?.trim() ||
    `Tổng hợp bài review ${category.name.toLowerCase()} tại Đà Nẵng mới nhất, thông tin giá cả và trải nghiệm thực tế.`;

  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical,
    },
    ...(isPaginated
      ? {
          robots: {
            index: false,
            follow: true,
          },
        }
      : {}),
    openGraph: {
      type: 'website',
      locale: 'vi_VN',
      url: canonical,
      siteName: SITE_NAME,
      title,
      description,
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export function buildPostMetadata(options: {
  post: PublishedPostDetail;
  siteUrl: string;
}): Metadata {
  const { post, siteUrl } = options;
  const title = post.metaTitle?.trim() || post.title;
  const description = post.metaDescription?.trim() || post.excerpt?.trim() || SITE_DESCRIPTION;
  const canonical = resolveCanonicalPostUrl(post, siteUrl);
  const coverImageUrl = post.coverImageUrl?.trim() || null;
  const coverImageAlt = post.coverImageAlt?.trim() || post.title;

  return {
    title: { absolute: title },
    description,
    alternates: {
      canonical,
    },
    openGraph: {
      type: 'article',
      locale: 'vi_VN',
      url: canonical,
      siteName: SITE_NAME,
      title,
      description,
      ...(post.publishedAt ? { publishedTime: post.publishedAt.toISOString() } : {}),
      modifiedTime: post.updatedAt.toISOString(),
      authors: [post.author.name],
      ...(post.category ? { section: post.category.name } : {}),
      ...(post.tags.length > 0 ? { tags: post.tags.map((tag) => tag.name) } : {}),
      ...(coverImageUrl
        ? {
            images: [
              {
                url: coverImageUrl,
                alt: coverImageAlt,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(coverImageUrl ? { images: [coverImageUrl] } : {}),
    },
  };
}

export function buildArticleJsonLd(post: PublishedPostDetail, siteUrl: string) {
  const canonical = resolveCanonicalPostUrl(post, siteUrl);
  const description = post.metaDescription?.trim() || post.excerpt?.trim() || SITE_DESCRIPTION;
  const publishedIso = (post.publishedAt ?? post.updatedAt).toISOString();
  const modifiedIso = post.updatedAt.toISOString();
  const keywords = [
    ...(post.targetKeyword ? [post.targetKeyword] : []),
    ...post.tags.map((tag) => tag.name),
  ];

  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description,
    inLanguage: 'vi-VN',
    datePublished: publishedIso,
    dateModified: modifiedIso,
    ...(post.coverImageUrl ? { image: [post.coverImageUrl] } : {}),
    author: {
      '@type': 'Person',
      name: post.author.name,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_NAME,
      url: `${siteUrl}/`,
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonical,
    },
    ...(post.category ? { articleSection: post.category.name } : {}),
    ...(keywords.length > 0 ? { keywords: Array.from(new Set(keywords)).join(', ') } : {}),
  };
}

export function buildPostBreadcrumbJsonLd(post: PublishedPostDetail, siteUrl: string) {
  const canonical = resolveCanonicalPostUrl(post, siteUrl);
  const items: Array<{
    '@type': 'ListItem';
    position: number;
    name: string;
    item: string;
  }> = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Trang chủ',
      item: `${siteUrl}/`,
    },
  ];

  if (post.category) {
    items.push({
      '@type': 'ListItem',
      position: 2,
      name: post.category.name,
      item: buildCanonicalCategoryUrl(siteUrl, post.category.slug),
    });
  }

  items.push({
    '@type': 'ListItem',
    position: items.length + 1,
    name: post.title,
    item: canonical,
  });

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items,
  };
}

export function buildCategoryBreadcrumbJsonLd(category: NavCategoryItem, siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Trang chủ',
        item: `${siteUrl}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: category.name,
        item: buildCanonicalCategoryUrl(siteUrl, category.slug),
      },
    ],
  };
}

/**
 * Safely serializes JSON-LD to prevent `</script>` tag breakout XSS.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}
