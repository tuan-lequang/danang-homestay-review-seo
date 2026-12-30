import type { Database } from '@danang/db';
import { describe, expect, it, vi } from 'vitest';
import { buildLinkRel } from '@/components/editor/TiptapEditor';
import { revalidatePostChange, triggerBlogRevalidate } from '@/lib/revalidate';
import { updateCmsPost } from '@/lib/services/posts';

const MOCK_REVALIDATE_SECRET = 'example_mock_revalidate_secret_min_32_chars';
const MOCK_BLOG_URL = 'https://blog.example.com';

describe('Blog revalidate webhook contract & resilience', () => {
  it('calls POST {BLOG_URL}/api/revalidate with x-revalidate-secret and valid payload', async () => {
    const mockFetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ revalidated: true }), { status: 200 }));

    const result = await revalidatePostChange(
      {
        previousStatus: 'DRAFT',
        nextStatus: 'PUBLISHED',
        wasEverPublished: false,
        slug: 'homestay-gan-bien-my-khe-da-nang',
        categorySlug: 'review-khu-vuc',
      },
      {
        fetchImpl: mockFetch as unknown as typeof fetch,
        blogUrl: MOCK_BLOG_URL,
        secret: MOCK_REVALIDATE_SECRET,
      },
    );

    expect(result).toEqual({
      triggered: true,
      ok: true,
      statusCode: 200,
      warning: null,
    });
    expect(mockFetch).toHaveBeenCalledTimes(1);

    const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://blog.example.com/api/revalidate');
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>)['x-revalidate-secret']).toBe(
      MOCK_REVALIDATE_SECRET,
    );
    expect(JSON.parse(String(init.body))).toEqual({
      slug: 'homestay-gan-bien-my-khe-da-nang',
      categorySlug: 'review-khu-vuc',
    });
  });

  it('skips webhook when saving an unpublished DRAFT, and triggers on archive/delete of PUBLISHED posts', async () => {
    const mockFetch = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    const opts = {
      fetchImpl: mockFetch as unknown as typeof fetch,
      blogUrl: MOCK_BLOG_URL,
      secret: MOCK_REVALIDATE_SECRET,
    };

    const draftResult = await revalidatePostChange(
      {
        previousStatus: 'DRAFT',
        nextStatus: 'DRAFT',
        wasEverPublished: false,
        slug: 'ban-nhap-chua-xuat-ban',
      },
      opts,
    );
    expect(draftResult.triggered).toBe(false);
    expect(draftResult.ok).toBe(true);
    expect(mockFetch).not.toHaveBeenCalled();

    const archiveResult = await revalidatePostChange(
      {
        previousStatus: 'PUBLISHED',
        nextStatus: 'ARCHIVED',
        wasEverPublished: true,
        slug: 'homestay-da-nang-gan-bien',
        categorySlug: 'gia-re-view-dep',
      },
      opts,
    );
    expect(archiveResult.triggered).toBe(true);
    expect(archiveResult.ok).toBe(true);

    const deleteResult = await revalidatePostChange(
      {
        previousStatus: 'ARCHIVED',
        nextStatus: null,
        wasEverPublished: true,
        slug: 'homestay-da-nang-gan-bien',
        categorySlug: 'gia-re-view-dep',
        deleted: true,
      },
      opts,
    );
    expect(deleteResult.triggered).toBe(true);
    expect(deleteResult.ok).toBe(true);
    expect(mockFetch).toHaveBeenCalledTimes(2);
  });

  it('handles temporary webhook failure gracefully without throwing or leaking REVALIDATE_SECRET', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    // Case 1: HTTP 503 temporary outage
    const mockFetch503 = vi.fn().mockResolvedValue(new Response('Service Unavailable', { status: 503 }));
    const res503 = await triggerBlogRevalidate(
      { slug: 'review-homestay-da-nang', oldSlug: 'review-homestay-da-nang-cu' },
      {
        fetchImpl: mockFetch503 as unknown as typeof fetch,
        blogUrl: MOCK_BLOG_URL,
        secret: MOCK_REVALIDATE_SECRET,
      },
    );
    expect(res503.triggered).toBe(true);
    expect(res503.ok).toBe(false);
    expect(res503.statusCode).toBe(503);
    expect(res503.warning).toBeTruthy();

    // Case 2: Network failure / timeout
    const mockFetchErr = vi.fn().mockRejectedValue(new Error('ECONNREFUSED blog unreachable'));
    const resErr = await triggerBlogRevalidate(
      { slug: 'review-homestay-da-nang' },
      {
        fetchImpl: mockFetchErr as unknown as typeof fetch,
        blogUrl: MOCK_BLOG_URL,
        secret: MOCK_REVALIDATE_SECRET,
      },
    );
    expect(resErr.triggered).toBe(true);
    expect(resErr.ok).toBe(false);
    expect(resErr.warning).toBeTruthy();

    // Verify secret never appears in logs
    const loggedText = warnSpy.mock.calls.map((args) => args.join(' ')).join('\n');
    expect(loggedText).not.toContain(MOCK_REVALIDATE_SECRET);
  });
});

describe('Publish, slug 301 redirect, and non-rollback on webhook error', () => {
  const POST_ID = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const CATEGORY_ID = '11111111-1111-4111-8111-111111111111';
  const TAG_ID = '22222222-2222-4222-8222-222222222222';
  const AUTHOR_ID = '33333333-3333-4333-8333-333333333333';

  function createMockDbForPostUpdate(currentSlug: string, updatedSlug: string) {
    let getPostCalls = 0;

    const makePostRow = (slug: string) => ({
      id: POST_ID,
      title: 'Review Homestay Đà Nẵng Gần Biển Mỹ Khê 2026',
      slug,
      excerpt: 'Đánh giá chi tiết các homestay đẹp, gần biển Mỹ Khê với mức giá thực tế.',
      content: '<h2>Tổng quan</h2><p>Nội dung review chi tiết homestay gần biển Mỹ Khê.</p>',
      coverImageUrl: 'https://res.cloudinary.com/example/image/upload/v1/cover.webp',
      coverImageAlt: 'Phòng homestay sáng thoáng gần biển Mỹ Khê',
      status: 'PUBLISHED' as const,
      categoryId: CATEGORY_ID,
      metaTitle: 'Review Homestay Đà Nẵng Gần Biển Mỹ Khê Đáng Ở Nhất 2026',
      metaDescription:
        'Review homestay gần biển Mỹ Khê Đà Nẵng chi tiết vị trí, tiện ích, mức giá thực tế và kinh nghiệm chọn phòng đẹp không bị hớ cho chuyến du lịch.',
      targetKeyword: 'homestay gần biển mỹ khê đà nẵng',
      canonicalUrl: null,
      publishedAt: new Date('2026-12-01T08:00:00Z'),
      createdAt: new Date('2026-12-01T07:00:00Z'),
      updatedAt: new Date('2026-12-30T08:00:00Z'),
      authorId: AUTHOR_ID,
      authorName: 'Admin',
      categoryName: 'Review theo khu vực',
      categorySlug: 'review-khu-vuc',
    });

    const selectMock = vi.fn(() => ({
      from: vi.fn((table: unknown) => {
        const tableName =
          typeof table === 'object' && table !== null
            ? String((table as Record<symbol, unknown>)[Symbol.for('drizzle:Name')] ?? '')
            : '';

        if (tableName === 'posts') {
          return {
            innerJoin: vi.fn(() => ({
              leftJoin: vi.fn(() => ({
                where: vi.fn(() => ({
                  limit: vi.fn().mockImplementation(async () => {
                    getPostCalls += 1;
                    return [makePostRow(getPostCalls === 1 ? currentSlug : updatedSlug)];
                  }),
                })),
              })),
            })),
            where: vi.fn(() => ({
              limit: vi.fn().mockResolvedValue([]), // No slug collision
            })),
          };
        }

        if (tableName === 'post_tags') {
          return {
            where: vi.fn().mockResolvedValue([{ tagId: TAG_ID }]),
          };
        }

        if (tableName === 'categories') {
          return {
            where: vi.fn(() => ({
              limit: vi.fn().mockResolvedValue([{ id: CATEGORY_ID, slug: 'review-khu-vuc' }]),
            })),
          };
        }

        if (tableName === 'tags') {
          return {
            where: vi.fn().mockResolvedValue([{ id: TAG_ID }]),
          };
        }

        return {
          where: vi.fn(() => ({
            limit: vi.fn().mockResolvedValue([]),
          })),
        };
      }),
    }));

    const tx = {
      update: vi.fn(() => ({
        set: vi.fn(() => ({
          where: vi.fn().mockResolvedValue(undefined),
        })),
      })),
      delete: vi.fn(() => ({
        where: vi.fn().mockResolvedValue(undefined),
      })),
      insert: vi.fn(() => ({
        values: vi.fn(() => ({
          onConflictDoNothing: vi.fn().mockResolvedValue(undefined),
        })),
      })),
    };

    const db = {
      select: selectMock,
      transaction: vi.fn(async (cb: (client: typeof tx) => Promise<unknown>) => cb(tx)),
    };

    return { db: db as unknown as Database, tx };
  }

  it('calls updatePostSlugWithRedirect on slug change and preserves DB save when webhook fails temporarily', async () => {
    const oldSlug = 'homestay-my-khe-cu';
    const newSlug = 'homestay-gan-bien-my-khe-da-nang';
    const { db, tx } = createMockDbForPostUpdate(oldSlug, newSlug);

    const mockUpdateSlug = vi.fn().mockResolvedValue({
      post: { id: POST_ID, slug: newSlug },
      oldSlug,
      newSlug,
      redirectCreated: true,
    });

    const mockFindDuplicate = vi.fn().mockResolvedValue([]);
    const failingFetch = vi.fn().mockResolvedValue(new Response('Internal Error', { status: 500 }));
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const result = await updateCmsPost(
      POST_ID,
      {
        status: 'PUBLISHED',
        title: 'Review Homestay Đà Nẵng Gần Biển Mỹ Khê 2026',
        slug: newSlug,
        excerpt: 'Đánh giá chi tiết các homestay đẹp, gần biển Mỹ Khê với mức giá thực tế.',
        content: '<h2>Tổng quan</h2><p>Nội dung review chi tiết homestay gần biển Mỹ Khê.</p>',
        coverImageUrl: 'https://res.cloudinary.com/example/image/upload/v1/cover.webp',
        coverImageAlt: 'Phòng homestay sáng thoáng gần biển Mỹ Khê',
        categoryId: CATEGORY_ID,
        tagIds: [TAG_ID],
        metaTitle: 'Review Homestay Đà Nẵng Gần Biển Mỹ Khê Đáng Ở Nhất 2026',
        metaDescription:
          'Review homestay gần biển Mỹ Khê Đà Nẵng chi tiết vị trí, tiện ích, mức giá thực tế và kinh nghiệm chọn phòng đẹp không bị hớ cho chuyến du lịch.',
        targetKeyword: 'homestay gần biển mỹ khê đà nẵng',
      },
      {
        db,
        updateSlugWithRedirect: mockUpdateSlug,
        findDuplicateKeyword: mockFindDuplicate,
        revalidate: (params) =>
          revalidatePostChange(params, {
            fetchImpl: failingFetch as unknown as typeof fetch,
            blogUrl: MOCK_BLOG_URL,
            secret: MOCK_REVALIDATE_SECRET,
          }),
      },
    );

    // 1. 301 redirect helper was invoked with old -> new slug
    expect(mockUpdateSlug).toHaveBeenCalledWith(db, {
      postId: POST_ID,
      newSlug,
    });
    expect(result.redirectCreated).toBe(true);

    // 2. DB transaction succeeded and was NOT rolled back even though webhook returned 500
    expect(tx.update).toHaveBeenCalledTimes(1);
    expect(result.post.slug).toBe(newSlug);

    // 3. Revalidate webhook received both new slug, oldSlug, and categorySlug, and returned soft warning
    expect(failingFetch).toHaveBeenCalledTimes(1);
    const [, init] = failingFetch.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toEqual({
      slug: newSlug,
      oldSlug,
      categorySlug: 'review-khu-vuc',
    });
    expect(result.revalidation.triggered).toBe(true);
    expect(result.revalidation.ok).toBe(false);
    expect(result.revalidation.warning).toBeTruthy();

    // 4. Secret was never logged
    expect(warnSpy.mock.calls.flat().join(' ')).not.toContain(MOCK_REVALIDATE_SECRET);
  });

  it('builds safe rel attributes for internal, new-tab, and booking/affiliate links', () => {
    expect(buildLinkRel({ openInNewTab: false, isAffiliate: false })).toBeNull();
    expect(buildLinkRel({ openInNewTab: true, isAffiliate: false })).toBe('noopener noreferrer');
    expect(buildLinkRel({ openInNewTab: false, isAffiliate: true })).toBe('nofollow sponsored');
    expect(buildLinkRel({ openInNewTab: true, isAffiliate: true })).toBe(
      'noopener noreferrer nofollow sponsored',
    );
  });
});
