import { describe, expect, it } from 'vitest';
import {
  archivedPostSchema,
  draftPostSchema,
  evaluateSeoMeta,
  getPostSchemaForStatus,
  mediaUploadSchema,
  publishedPostSchema,
  revalidatePayloadSchema,
} from '../index.js';

const VALID_CATEGORY_ID = '11111111-1111-4111-8111-111111111111';
const VALID_TAG_ID_1 = '22222222-2222-4222-8222-222222222222';
const VALID_TAG_ID_2 = '33333333-3333-4333-8333-333333333333';

const validPublishedPayload = {
  status: 'PUBLISHED' as const,
  title: 'Review Homestay Đà Nẵng 2026: 12 Chỗ Ở Đáng Tiền Nhất',
  slug: 'review-homestay-da-nang',
  excerpt:
    'Tổng hợp đánh giá thực tế các homestay đẹp, sạch và vị trí thuận tiện tại Mỹ Khê, An Thượng và Sơn Trà.',
  content:
    '<h2>Kinh nghiệm chọn khu vực</h2><p>Nếu ưu tiên tắm biển, Mỹ Khê và An Thượng là lựa chọn hàng đầu.</p>',
  coverImageUrl: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85',
  coverImageAlt: 'Phòng homestay sáng thoáng có ban công nhìn ra biển Đà Nẵng',
  categoryId: VALID_CATEGORY_ID,
  tagIds: [VALID_TAG_ID_1, VALID_TAG_ID_2, VALID_TAG_ID_1],
  metaTitle: 'Review Homestay Đà Nẵng 2026: Top 12 Chỗ Ở Đáng Tiền Nhất',
  metaDescription:
    'Review homestay Đà Nẵng chi tiết theo từng khu vực Mỹ Khê, An Thượng, Sơn Trà với mức giá thực tế, ưu nhược điểm rõ ràng và mẹo đặt phòng tiết kiệm.',
  targetKeyword: 'review homestay đà nẵng',
  canonicalUrl: 'https://dananghomestay.vn/bai-viet/review-homestay-da-nang',
};

describe('draftPostSchema', () => {
  it('accepts minimal draft with only title and optional empty fields', () => {
    const result = draftPostSchema.safeParse({
      title: 'Bản nháp review homestay Mỹ Khê',
      slug: '',
      excerpt: '',
      content: '',
      coverImageUrl: '',
      coverImageAlt: '',
      categoryId: '',
      metaTitle: '',
      metaDescription: '',
      targetKeyword: '',
      canonicalUrl: '',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.status).toBe('DRAFT');
      expect(result.data.slug).toBeNull();
      expect(result.data.categoryId).toBeNull();
      expect(result.data.tagIds).toEqual([]);
    }
  });

  it('rejects draft when title is missing or blank', () => {
    expect(draftPostSchema.safeParse({ title: '   ' }).success).toBe(false);
    expect(draftPostSchema.safeParse({}).success).toBe(false);
  });

  it('rejects invalid slug or dangerous URL when provided on a draft', () => {
    expect(
      draftPostSchema.safeParse({
        title: 'Nháp có slug sai',
        slug: 'Slug Có Dấu',
      }).success,
    ).toBe(false);

    expect(
      draftPostSchema.safeParse({
        title: 'Nháp có URL nguy hiểm',
        coverImageUrl: 'javascript:alert(1)',
      }).success,
    ).toBe(false);
  });
});

describe('publishedPostSchema', () => {
  it('accepts complete valid published payload and deduplicates tagIds', () => {
    const result = publishedPostSchema.safeParse(validPublishedPayload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.tagIds).toEqual([VALID_TAG_ID_1, VALID_TAG_ID_2]);
    }
  });

  it('rejects published payload missing any required field', () => {
    const requiredFields = [
      'title',
      'slug',
      'excerpt',
      'content',
      'coverImageUrl',
      'coverImageAlt',
      'categoryId',
      'metaTitle',
      'metaDescription',
    ] as const;

    for (const field of requiredFields) {
      const broken = { ...validPublishedPayload, [field]: '' };
      expect(publishedPostSchema.safeParse(broken).success).toBe(false);
    }
  });

  it('rejects empty HTML body, invalid slug, and protocol-relative or javascript URLs', () => {
    expect(
      publishedPostSchema.safeParse({
        ...validPublishedPayload,
        content: '<p>   &nbsp;  </p>',
      }).success,
    ).toBe(false);

    expect(
      publishedPostSchema.safeParse({
        ...validPublishedPayload,
        slug: 'homestay-đà-nẵng',
      }).success,
    ).toBe(false);

    expect(
      publishedPostSchema.safeParse({
        ...validPublishedPayload,
        coverImageUrl: '//evil.example/img.jpg',
      }).success,
    ).toBe(false);

    expect(
      publishedPostSchema.safeParse({
        ...validPublishedPayload,
        canonicalUrl: 'javascript:alert(1)',
      }).success,
    ).toBe(false);
  });

  it('routes status schemas via getPostSchemaForStatus and supports ARCHIVED', () => {
    expect(getPostSchemaForStatus('DRAFT')).toBe(draftPostSchema);
    expect(getPostSchemaForStatus('PUBLISHED')).toBe(publishedPostSchema);
    expect(getPostSchemaForStatus('ARCHIVED')).toBe(archivedPostSchema);

    expect(
      archivedPostSchema.safeParse({
        status: 'ARCHIVED',
        title: 'Bài viết đã lưu trữ',
      }).success,
    ).toBe(true);
  });
});

describe('SEO meta, media, and revalidate helpers', () => {
  it('evaluates optimal vs too_short vs too_long SEO lengths and keyword presence', () => {
    const evaluation = evaluateSeoMeta({
      metaTitle: validPublishedPayload.metaTitle,
      metaDescription: validPublishedPayload.metaDescription,
      slug: validPublishedPayload.slug,
      targetKeyword: validPublishedPayload.targetKeyword,
    });

    expect(evaluation.metaTitle.status).toBe('optimal');
    expect(evaluation.metaDescription.status).toBe('optimal');
    expect(evaluation.keywordInMetaTitle).toBe(true);
    expect(evaluation.keywordInMetaDescription).toBe(true);
    expect(evaluation.keywordInSlug).toBe(true);

    const shortEval = evaluateSeoMeta({
      metaTitle: 'Ngắn quá',
      metaDescription: 'Mô tả rất ngắn',
    });
    expect(shortEval.metaTitle.status).toBe('too_short');
    expect(shortEval.metaDescription.status).toBe('too_short');
  });

  it('validates media upload rules (JPEG/PNG/WebP, <= 5MB) and rejects SVG', () => {
    expect(
      mediaUploadSchema.safeParse({
        mimeType: 'image/webp',
        sizeBytes: 1_024_000,
        altText: 'Ảnh phòng homestay',
      }).success,
    ).toBe(true);

    expect(
      mediaUploadSchema.safeParse({
        mimeType: 'image/svg+xml',
        sizeBytes: 5_000,
      }).success,
    ).toBe(false);

    expect(
      mediaUploadSchema.safeParse({
        mimeType: 'image/jpeg',
        sizeBytes: 6 * 1024 * 1024,
      }).success,
    ).toBe(false);
  });

  it('validates revalidate webhook payload', () => {
    expect(
      revalidatePayloadSchema.safeParse({
        slug: 'review-homestay-da-nang',
        oldSlug: 'old-slug',
        categorySlug: 'cam-nang-review',
      }).success,
    ).toBe(true);

    expect(
      revalidatePayloadSchema.safeParse({
        slug: 'Invalid Slug',
      }).success,
    ).toBe(false);
  });
});
