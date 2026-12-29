import { RELATED_POSTS_DEFAULT_LIMIT, type PostStatus } from '../constants/enums.js';

export interface RelatedPostSource {
  id: string;
  categoryId: string | null;
  tagIds: readonly string[];
}

export interface RelatedPostCandidate {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  coverImageUrl: string | null;
  coverImageAlt: string | null;
  status: PostStatus;
  categoryId: string | null;
  tagIds: readonly string[];
  publishedAt: Date | string | null;
}

interface RankedCandidate<T extends RelatedPostCandidate> {
  candidate: T;
  isRelated: number;
  score: number;
  sameCategory: number;
  sharedTagCount: number;
  publishedTime: number;
}

function toTimestamp(value: Date | string | null): number {
  if (!value) {
    return 0;
  }
  const ms = value instanceof Date ? value.getTime() : new Date(value).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

/**
 * Select up to `limit` (default 3) PUBLISHED related posts excluding the current post.
 * Ranking priority:
 * 1. Related candidates (same category or at least 1 shared tag) before fallback posts.
 * 2. Relevance score = (sameCategory ? 2 : 0) + sharedTagCount.
 * 3. Tie-breakers: sameCategory DESC, sharedTagCount DESC, publishedAt DESC, id ASC.
 * 4. Automatically backfills with newest PUBLISHED posts when fewer than `limit` match.
 */
export function selectRelatedPosts<T extends RelatedPostCandidate>(
  currentPost: RelatedPostSource,
  candidates: readonly T[],
  limit = RELATED_POSTS_DEFAULT_LIMIT,
): T[] {
  if (limit <= 0) {
    return [];
  }

  const currentTagSet = new Set(currentPost.tagIds);
  const ranked: RankedCandidate<T>[] = [];

  for (const candidate of candidates) {
    if (candidate.status !== 'PUBLISHED' || candidate.id === currentPost.id) {
      continue;
    }

    const sameCategory =
      currentPost.categoryId !== null && candidate.categoryId === currentPost.categoryId ? 1 : 0;

    let sharedTagCount = 0;
    if (currentTagSet.size > 0 && candidate.tagIds.length > 0) {
      const uniqueCandidateTags = new Set(candidate.tagIds);
      for (const tagId of uniqueCandidateTags) {
        if (currentTagSet.has(tagId)) {
          sharedTagCount += 1;
        }
      }
    }

    const isRelated = sameCategory > 0 || sharedTagCount > 0 ? 1 : 0;
    const score = sameCategory * 2 + sharedTagCount;

    ranked.push({
      candidate,
      isRelated,
      score,
      sameCategory,
      sharedTagCount,
      publishedTime: toTimestamp(candidate.publishedAt),
    });
  }

  ranked.sort((a, b) => {
    if (b.isRelated !== a.isRelated) return b.isRelated - a.isRelated;
    if (b.score !== a.score) return b.score - a.score;
    if (b.sameCategory !== a.sameCategory) return b.sameCategory - a.sameCategory;
    if (b.sharedTagCount !== a.sharedTagCount) return b.sharedTagCount - a.sharedTagCount;
    if (b.publishedTime !== a.publishedTime) return b.publishedTime - a.publishedTime;
    return a.candidate.id.localeCompare(b.candidate.id);
  });

  return ranked.slice(0, limit).map((entry) => entry.candidate);
}
