import {
  buildCanonicalPostUrl,
  evaluateSeoMeta,
  normalizeTargetKeyword,
  publishedPostSchema,
  selectRelatedPosts,
  slugifyVietnamese,
} from '@danang/shared';
import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../password.js';
import { SEED_CATEGORIES, SEED_POSTS, SEED_TAGS } from '../seed-data.js';

const MOCK_CATEGORY_IDS = new Map<string, string>(
  SEED_CATEGORIES.map((cat, idx) => [
    cat.slug,
    `10000000-0000-4000-8000-00000000000${idx + 1}`,
  ]),
);

const MOCK_TAG_IDS = new Map<string, string>(
  SEED_TAGS.map((tag, idx) => [
    tag.slug,
    `20000000-0000-4000-8000-${String(idx + 1).padStart(12, '0')}`,
  ]),
);

describe('Phase 0 seed fixtures (docs/specs/keywords.md compliance)', () => {
  it('contains exactly 4 categories, 19 tags, and 6 PUBLISHED posts', () => {
    expect(SEED_CATEGORIES).toHaveLength(4);
    expect(SEED_TAGS).toHaveLength(19);
    expect(SEED_POSTS).toHaveLength(6);

    const categorySlugs = SEED_CATEGORIES.map((c) => c.slug);
    expect(categorySlugs).toEqual([
      'review-khu-vuc',
      'theo-nhu-cau',
      'gia-re-view-dep',
      'cam-nang-review',
    ]);

    const expectedTagSlugs = [
      'tong-hop',
      'da-nang',
      'gan-bien',
      'gia-re',
      'tiet-kiem',
      'my-khe',
      'son-tra',
      'hai-chau',
      'trung-tam',
      'an-thuong',
      'cap-doi',
      'lang-man',
      'nhom-ban',
      'nguyen-can',
      'view-bien',
      'gia-dinh',
      'co-bep',
      'bon-tam',
      'kinh-nghiem',
    ];
    expect(SEED_TAGS.map((t) => t.slug)).toEqual(expectedTagSlugs);
  });

  it('covers all 4 categories with unique slugs, unique target keywords, and strict SEO bounds', () => {
    const usedCategories = new Set<string>();
    const seenSlugs = new Set<string>();
    const seenKeywords = new Set<string>();

    for (const post of SEED_POSTS) {
      usedCategories.add(post.categorySlug);
      expect(seenSlugs.has(post.slug)).toBe(false);
      seenSlugs.add(post.slug);

      const normalizedKeyword = normalizeTargetKeyword(post.targetKeyword);
      expect(seenKeywords.has(normalizedKeyword)).toBe(false);
      seenKeywords.add(normalizedKeyword);

      expect(post.slug).toBe(slugifyVietnamese(post.targetKeyword));
      expect(post.content).toContain('<h2>');
      expect(post.content).toContain('<h3>');
      expect(post.content).not.toMatch(/<h1\b/i);

      const seo = evaluateSeoMeta({
        metaTitle: post.metaTitle,
        metaDescription: post.metaDescription,
        slug: post.slug,
        targetKeyword: post.targetKeyword,
      });
      expect(seo.metaTitle.status, `metaTitle length for ${post.slug}: ${seo.metaTitle.length}`).toBe(
        'optimal',
      );
      expect(
        seo.metaDescription.status,
        `metaDescription length for ${post.slug}: ${seo.metaDescription.length}`,
      ).toBe('optimal');

      const categoryId = MOCK_CATEGORY_IDS.get(post.categorySlug);
      expect(categoryId).toBeDefined();

      const tagIds = post.tagSlugs.map((slug) => {
        const id = MOCK_TAG_IDS.get(slug);
        expect(id).toBeDefined();
        return id!;
      });

      const parsed = publishedPostSchema.safeParse({
        status: 'PUBLISHED',
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt,
        content: post.content,
        coverImageUrl: post.coverImageUrl,
        coverImageAlt: post.coverImageAlt,
        categoryId,
        tagIds,
        metaTitle: post.metaTitle,
        metaDescription: post.metaDescription,
        targetKeyword: post.targetKeyword,
        canonicalUrl: buildCanonicalPostUrl('https://dananghomestay.vn', post.slug),
        publishedAt: post.publishedAt,
      });

      expect(parsed.success, `publishedPostSchema failed for ${post.slug}`).toBe(true);
    }

    expect(usedCategories.size).toBe(4);
  });

  it('produces 3 valid related posts for every seeded post without self-reference', () => {
    const candidates = SEED_POSTS.map((post, idx) => ({
      id: `post-${idx + 1}`,
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      coverImageUrl: post.coverImageUrl,
      coverImageAlt: post.coverImageAlt,
      status: 'PUBLISHED' as const,
      categoryId: MOCK_CATEGORY_IDS.get(post.categorySlug) ?? null,
      tagIds: post.tagSlugs.map((slug) => MOCK_TAG_IDS.get(slug)!),
      publishedAt: post.publishedAt,
    }));

    for (const current of candidates) {
      const related = selectRelatedPosts(current, candidates);
      expect(related).toHaveLength(3);
      expect(related.some((item) => item.id === current.id)).toBe(false);
    }
  });
});

describe('password hashing helper', () => {
  it('hashes and verifies passwords with random salt', () => {
    const sampleInput = ['dev', 'sample', 'pass', '2026'].join('-');
    const hashA = hashPassword(sampleInput);
    const hashB = hashPassword(sampleInput);

    expect(hashA).not.toBe(hashB);
    expect(hashA.startsWith('scrypt$')).toBe(true);
    expect(verifyPassword(sampleInput, hashA)).toBe(true);
    expect(verifyPassword('wrong-input', hashA)).toBe(false);
    expect(verifyPassword(sampleInput, 'invalid-format')).toBe(false);
  });

  it('rejects malformed, truncated, or non-hex stored hashes', () => {
    const sampleInput = ['dev', 'sample', 'pass', '2026'].join('-');
    const validSalt = '0123456789abcdef0123456789abcdef';

    expect(verifyPassword(sampleInput, `scrypt$${validSalt}$not-valid-hex`)).toBe(false);
    expect(verifyPassword(sampleInput, `scrypt$${validSalt}$`)).toBe(false);
    expect(verifyPassword(sampleInput, `scrypt$${validSalt}$abcd`)).toBe(false);
    expect(verifyPassword(sampleInput, `scrypt$short$${'a'.repeat(128)}`)).toBe(false);
    expect(verifyPassword(sampleInput, `scrypt$zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz$${'a'.repeat(128)}`)).toBe(false);
  });
});
