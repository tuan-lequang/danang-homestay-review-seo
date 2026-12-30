import { slugifyVietnamese } from '@danang/shared';
import sanitizeHtml from 'sanitize-html';

export interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface SanitizedArticleResult {
  html: string;
  toc: TocItem[];
}

export const ALLOWED_ARTICLE_TAGS = [
  'p',
  'br',
  'h2',
  'h3',
  'strong',
  'em',
  'ul',
  'ol',
  'li',
  'blockquote',
  'a',
  'img',
] as const;

const ALLOWED_REL_TOKENS = new Set(['noopener', 'noreferrer', 'nofollow', 'sponsored', 'ugc']);

const RESERVED_DOM_IDS = new Set([
  'window',
  'document',
  'location',
  'top',
  'self',
  'parent',
  'frames',
  'history',
  'navigator',
  'constructor',
  'prototype',
  '__proto__',
]);

const NON_TEXT_TAGS = [
  'script',
  'style',
  'iframe',
  'noscript',
  'textarea',
  'option',
  'template',
  'svg',
  'math',
  'object',
  'embed',
  'form',
];

function stripControlChars(value: string): string {
  // Remove ASCII control characters (0x00-0x1F, 0x7F) that browsers may ignore inside URL schemes.
  let cleaned = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code > 0x1f && code !== 0x7f) {
      cleaned += value[i];
    }
  }
  return cleaned.trim();
}

function isSafeLinkHref(rawHref: string | undefined): string | null {
  if (!rawHref) {
    return null;
  }
  const cleaned = stripControlChars(rawHref);
  if (!cleaned) {
    return null;
  }
  if (cleaned.startsWith('#')) {
    return cleaned;
  }
  if (cleaned.startsWith('/')) {
    return cleaned.startsWith('//') ? null : cleaned;
  }
  try {
    const parsed = new URL(cleaned);
    if (
      parsed.protocol === 'http:' ||
      parsed.protocol === 'https:' ||
      parsed.protocol === 'mailto:'
    ) {
      return cleaned;
    }
    return null;
  } catch {
    return null;
  }
}

function isSafeImageSrc(rawSrc: string | undefined): string | null {
  if (!rawSrc) {
    return null;
  }
  const cleaned = stripControlChars(rawSrc);
  if (!cleaned) {
    return null;
  }
  if (cleaned.startsWith('/')) {
    return cleaned.startsWith('//') ? null : cleaned;
  }
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return cleaned;
    }
    return null;
  } catch {
    return null;
  }
}

function normalizeRelAttribute(rawRel: string | undefined, isBlankTarget: boolean): string | null {
  const orderedTokens: string[] = [];
  const seen = new Set<string>();

  if (rawRel) {
    for (const token of rawRel.split(/\s+/)) {
      const normalized = token.trim().toLowerCase();
      if (normalized && ALLOWED_REL_TOKENS.has(normalized) && !seen.has(normalized)) {
        seen.add(normalized);
        orderedTokens.push(normalized);
      }
    }
  }

  if (isBlankTarget) {
    if (!seen.has('noopener')) {
      seen.add('noopener');
      orderedTokens.push('noopener');
    }
    if (!seen.has('noreferrer')) {
      seen.add('noreferrer');
      orderedTokens.push('noreferrer');
    }
  }

  return orderedTokens.length > 0 ? orderedTokens.join(' ') : null;
}

function decodeHtmlEntities(input: string): string {
  const namedEntities: Record<string, string> = {
    amp: '&',
    lt: '<',
    gt: '>',
    quot: '"',
    apos: "'",
    nbsp: ' ',
    ndash: '–',
    mdash: '—',
  };

  return input.replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (match, entity: string) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      const codePoint = Number.parseInt(entity.slice(2), 16);
      return Number.isNaN(codePoint) || codePoint < 0 || codePoint > 0x10ffff
        ? match
        : String.fromCodePoint(codePoint);
    }
    if (entity.startsWith('#')) {
      const codePoint = Number.parseInt(entity.slice(1), 10);
      return Number.isNaN(codePoint) || codePoint < 0 || codePoint > 0x10ffff
        ? match
        : String.fromCodePoint(codePoint);
    }
    const lower = entity.toLowerCase();
    return namedEntities[lower] ?? match;
  });
}

function extractPlainTextFromHtml(fragment: string): string {
  return decodeHtmlEntities(fragment.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function createUniqueHeadingId(
  headingText: string,
  usedIds: Map<string, number>,
  fallbackIndex: number,
): string {
  let baseSlug = slugifyVietnamese(headingText);
  if (!baseSlug) {
    baseSlug = `muc-${fallbackIndex}`;
  }
  if (RESERVED_DOM_IDS.has(baseSlug)) {
    baseSlug = `${baseSlug}-heading`;
  }

  const currentCount = usedIds.get(baseSlug) ?? 0;
  if (currentCount === 0) {
    usedIds.set(baseSlug, 1);
    return baseSlug;
  }

  let candidateIndex = currentCount + 1;
  let candidate = `${baseSlug}-${candidateIndex}`;
  while (usedIds.has(candidate)) {
    candidateIndex += 1;
    candidate = `${baseSlug}-${candidateIndex}`;
  }

  usedIds.set(baseSlug, candidateIndex);
  usedIds.set(candidate, 1);
  return candidate;
}

/**
 * Injects deterministic slugified `id` attributes into sanitized `<h2>`/`<h3>` elements
 * and builds a structured Table of Contents in document order.
 * Operates only on tags outside quoted attributes so attribute values can never match headings.
 */
function injectHeadingIdsAndExtractToc(sanitizedHtml: string): SanitizedArticleResult {
  const toc: TocItem[] = [];
  const usedIds = new Map<string, number>();

  // Because sanitize-html stripped all attributes on h2/h3 and escaped `<`/`>` inside attributes,
  // actual heading boundaries are guaranteed to be `<h2>...</h2>` and `<h3>...</h3>`.
  let fallbackCounter = 0;
  const htmlWithIds = sanitizedHtml.replace(
    /<(h[23])>([\s\S]*?)<\/\1>/gi,
    (fullMatch, rawTag: string, innerHtml: string) => {
      const tag = rawTag.toLowerCase() as 'h2' | 'h3';
      const plainText = extractPlainTextFromHtml(innerHtml);
      if (!plainText) {
        return fullMatch;
      }

      fallbackCounter += 1;
      const id = createUniqueHeadingId(plainText, usedIds, fallbackCounter);
      const level: 2 | 3 = tag === 'h2' ? 2 : 3;

      toc.push({ id, text: plainText, level });
      return `<${tag} id="${id}">${innerHtml}</${tag}>`;
    },
  );

  return {
    html: htmlWithIds,
    toc,
  };
}

export function sanitizeArticleHtml(rawHtml: string | null | undefined): SanitizedArticleResult {
  if (!rawHtml || rawHtml.trim().length === 0) {
    return { html: '', toc: [] };
  }

  const sanitized = sanitizeHtml(rawHtml, {
    allowedTags: [...ALLOWED_ARTICLE_TAGS],
    allowedAttributes: {
      a: ['href', 'target', 'rel'],
      img: ['src', 'alt'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowedSchemesByTag: {
      a: ['http', 'https', 'mailto'],
      img: ['http', 'https'],
    },
    allowProtocolRelative: false,
    disallowedTagsMode: 'discard',
    nonTextTags: NON_TEXT_TAGS,
    transformTags: {
      a: (tagName, attribs) => {
        const nextAttribs: Record<string, string> = {};
        const safeHref = isSafeLinkHref(attribs.href);
        if (safeHref) {
          nextAttribs.href = safeHref;
        }

        const isBlankTarget = attribs.target?.trim().toLowerCase() === '_blank';
        if (isBlankTarget) {
          nextAttribs.target = '_blank';
        }

        const normalizedRel = normalizeRelAttribute(attribs.rel, isBlankTarget);
        if (normalizedRel) {
          nextAttribs.rel = normalizedRel;
        }

        return {
          tagName,
          attribs: nextAttribs,
        };
      },
      img: (tagName, attribs) => {
        const nextAttribs: Record<string, string> = {};
        const safeSrc = isSafeImageSrc(attribs.src);
        if (safeSrc) {
          nextAttribs.src = safeSrc;
          nextAttribs.alt = (attribs.alt ?? '').trim();
        }

        return {
          tagName,
          attribs: nextAttribs,
        };
      },
    },
    exclusiveFilter: (frame) => {
      if (frame.tag === 'img' && !frame.attribs.src) {
        return true;
      }
      return false;
    },
  });

  return injectHeadingIdsAndExtractToc(sanitized);
}
