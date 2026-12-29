import { SEO_LIMITS } from '../constants/enums.js';
import { slugifyVietnamese } from './slugify.js';

export type SeoLengthStatus = 'empty' | 'too_short' | 'optimal' | 'too_long';

export interface SeoFieldCheck {
  length: number;
  minRecommended: number;
  maxRecommended: number;
  status: SeoLengthStatus;
}

export interface SeoMetaEvaluation {
  metaTitle: SeoFieldCheck;
  metaDescription: SeoFieldCheck;
  keywordInMetaTitle: boolean | null;
  keywordInMetaDescription: boolean | null;
  keywordInSlug: boolean | null;
}

function evaluateLength(
  value: string | null | undefined,
  minRecommended: number,
  maxRecommended: number,
): SeoFieldCheck {
  const length = (value ?? '').trim().length;
  let status: SeoLengthStatus = 'optimal';

  if (length === 0) {
    status = 'empty';
  } else if (length < minRecommended) {
    status = 'too_short';
  } else if (length > maxRecommended) {
    status = 'too_long';
  }

  return {
    length,
    minRecommended,
    maxRecommended,
    status,
  };
}

function containsNormalizedPhrase(haystack: string | null | undefined, keyword: string): boolean {
  const normalizedHaystack = slugifyVietnamese(haystack ?? '').replace(/-/g, ' ');
  const normalizedKeyword = slugifyVietnamese(keyword).replace(/-/g, ' ');
  if (!normalizedKeyword) {
    return false;
  }
  return normalizedHaystack.includes(normalizedKeyword);
}

export function evaluateSeoMeta(input: {
  metaTitle?: string | null;
  metaDescription?: string | null;
  slug?: string | null;
  targetKeyword?: string | null;
}): SeoMetaEvaluation {
  const keyword = (input.targetKeyword ?? '').trim();
  const hasKeyword = keyword.length > 0;
  const keywordSlug = hasKeyword ? slugifyVietnamese(keyword) : '';

  return {
    metaTitle: evaluateLength(
      input.metaTitle,
      SEO_LIMITS.META_TITLE_MIN_RECOMMENDED,
      SEO_LIMITS.META_TITLE_MAX_RECOMMENDED,
    ),
    metaDescription: evaluateLength(
      input.metaDescription,
      SEO_LIMITS.META_DESCRIPTION_MIN_RECOMMENDED,
      SEO_LIMITS.META_DESCRIPTION_MAX_RECOMMENDED,
    ),
    keywordInMetaTitle: hasKeyword ? containsNormalizedPhrase(input.metaTitle, keyword) : null,
    keywordInMetaDescription: hasKeyword
      ? containsNormalizedPhrase(input.metaDescription, keyword)
      : null,
    keywordInSlug: hasKeyword ? (input.slug ?? '').trim().includes(keywordSlug) : null,
  };
}
