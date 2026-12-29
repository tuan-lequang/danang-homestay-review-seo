import { describe, expect, it } from 'vitest';
import { selectRelatedPosts, type RelatedPostCandidate } from '../index.js';

function makePost(
  overrides: Partial<RelatedPostCandidate> & { id: string },
): RelatedPostCandidate {
  return {
    title: `Post ${overrides.id}`,
    slug: `post-${overrides.id}`,
    excerpt: 'Mô tả ngắn mẫu cho bài viết.',
    coverImageUrl: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85',
    coverImageAlt: 'Ảnh cover mẫu',
    status: 'PUBLISHED',
    categoryId: 'cat-default',
    tagIds: [],
    publishedAt: new Date('2026-01-01T00:00:00.000Z'),
    ...overrides,
  };
}

describe('selectRelatedPosts', () => {
  it('excludes current post, DRAFT posts, and ARCHIVED posts', () => {
    const current = { id: 'p-current', categoryId: 'cat-a', tagIds: ['t-1'] };
    const candidates: RelatedPostCandidate[] = [
      makePost({ id: 'p-current', categoryId: 'cat-a', tagIds: ['t-1'] }),
      makePost({ id: 'p-draft', status: 'DRAFT', categoryId: 'cat-a', tagIds: ['t-1'] }),
      makePost({ id: 'p-archived', status: 'ARCHIVED', categoryId: 'cat-a', tagIds: ['t-1'] }),
      makePost({ id: 'p-pub', status: 'PUBLISHED', categoryId: 'cat-b', tagIds: [] }),
    ];

    const related = selectRelatedPosts(current, candidates);
    expect(related.map((p) => p.id)).toEqual(['p-pub']);
  });

  it('ranks same category + shared tags highest, then caps results at 3', () => {
    const current = { id: 'p0', categoryId: 'cat-a', tagIds: ['t1', 't2', 't3'] };
    const candidates: RelatedPostCandidate[] = [
      makePost({
        id: 'same-cat-no-tag',
        categoryId: 'cat-a',
        tagIds: [],
        publishedAt: '2026-05-01T00:00:00.000Z',
      }),
      makePost({
        id: 'diff-cat-3-tags',
        categoryId: 'cat-b',
        tagIds: ['t1', 't2', 't3'],
        publishedAt: '2026-02-01T00:00:00.000Z',
      }),
      makePost({
        id: 'same-cat-2-tags',
        categoryId: 'cat-a',
        tagIds: ['t1', 't2'],
        publishedAt: '2026-01-01T00:00:00.000Z',
      }),
      makePost({
        id: 'diff-cat-1-tag-newest',
        categoryId: 'cat-c',
        tagIds: ['t1'],
        publishedAt: '2026-12-01T00:00:00.000Z',
      }),
    ];

    const related = selectRelatedPosts(current, candidates);
    expect(related).toHaveLength(3);
    // Scores: same-cat-2-tags (4) > diff-cat-3-tags (3) > same-cat-no-tag (2) > diff-cat-1-tag-newest (1)
    expect(related.map((p) => p.id)).toEqual([
      'same-cat-2-tags',
      'diff-cat-3-tags',
      'same-cat-no-tag',
    ]);
  });

  it('does not inflate score when candidate contains duplicate tagIds', () => {
    const current = { id: 'p0', categoryId: 'cat-a', tagIds: ['t1', 't2'] };
    const candidates: RelatedPostCandidate[] = [
      makePost({
        id: 'dup-tags',
        categoryId: 'cat-b',
        tagIds: ['t1', 't1', 't1', 't1'],
        publishedAt: '2026-05-01T00:00:00.000Z',
      }),
      makePost({
        id: 'two-unique-tags',
        categoryId: 'cat-b',
        tagIds: ['t1', 't2'],
        publishedAt: '2026-04-01T00:00:00.000Z',
      }),
    ];

    const related = selectRelatedPosts(current, candidates);
    expect(related.map((p) => p.id)).toEqual(['two-unique-tags', 'dup-tags']);
  });

  it('backfills with newest PUBLISHED posts when fewer than 3 match category or tags', () => {
    const current = { id: 'p7', categoryId: 'theo-nhu-cau', tagIds: ['cap-doi', 'lang-man'] };
    const candidates: RelatedPostCandidate[] = [
      makePost({
        id: 'p1',
        categoryId: 'cam-nang-review',
        tagIds: ['tong-hop', 'da-nang'],
        publishedAt: '2026-12-01T00:00:00.000Z',
      }),
      makePost({
        id: 'p2',
        categoryId: 'gia-re-view-dep',
        tagIds: ['gan-bien', 'tong-hop'],
        publishedAt: '2026-12-05T00:00:00.000Z',
      }),
      makePost({
        id: 'p4',
        categoryId: 'review-khu-vuc',
        tagIds: ['my-khe', 'gan-bien'],
        publishedAt: '2026-12-10T00:00:00.000Z',
      }),
      makePost({
        id: 'p10',
        categoryId: 'gia-re-view-dep',
        tagIds: ['my-khe', 'gia-re'],
        publishedAt: '2026-12-15T00:00:00.000Z',
      }),
      makePost({
        id: 'p11',
        categoryId: 'review-khu-vuc',
        tagIds: ['an-thuong', 'my-khe'],
        publishedAt: '2026-12-20T00:00:00.000Z',
      }),
    ];

    // No category or tag matches for p7 -> falls back to top 3 newest published posts
    const relatedForCouplePost = selectRelatedPosts(current, candidates);
    expect(relatedForCouplePost.map((p) => p.id)).toEqual(['p11', 'p10', 'p4']);

    // For p11 (review-khu-vuc + [an-thuong, my-khe]):
    // p4 (same cat + my-khe -> score 3), p10 (my-khe -> score 1), fallback newest remaining -> p2 (2026-12-05)
    const relatedForAnThuong = selectRelatedPosts(
      { id: 'p11', categoryId: 'review-khu-vuc', tagIds: ['an-thuong', 'my-khe'] },
      [...candidates, makePost({ id: 'p7', categoryId: 'theo-nhu-cau', tagIds: ['cap-doi', 'lang-man'], publishedAt: '2026-12-03T00:00:00.000Z' })],
    );
    expect(relatedForAnThuong.map((p) => p.id)).toEqual(['p4', 'p10', 'p2']);
  });

  it('handles empty candidate pool and zero limit safely', () => {
    const current = { id: 'p1', categoryId: 'cat-a', tagIds: ['t1'] };
    expect(selectRelatedPosts(current, [])).toEqual([]);
    expect(selectRelatedPosts(current, [makePost({ id: 'p2' })], 0)).toEqual([]);
  });
});
