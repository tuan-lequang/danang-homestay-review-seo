import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildRevalidatePaths, verifyRevalidateSecret } from '@/lib/revalidate';

const { revalidatePathMock } = vi.hoisted(() => ({
  revalidatePathMock: vi.fn(),
}));

vi.mock('next/cache', () => ({
  revalidatePath: revalidatePathMock,
}));

import { POST } from '../route';

function makeRequest(body: unknown, secret?: string): NextRequest {
  const headers = new Headers({ 'content-type': 'application/json' });
  if (secret !== undefined) {
    headers.set('x-revalidate-secret', secret);
  }
  return new NextRequest('http://localhost:3000/api/revalidate', {
    method: 'POST',
    headers,
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('verifyRevalidateSecret & buildRevalidatePaths', () => {
  it('verifies matching secrets in constant time and rejects mismatched or empty values', () => {
    expect(verifyRevalidateSecret('super-secret-token-123', 'super-secret-token-123')).toBe(true);
    expect(verifyRevalidateSecret('wrong-secret', 'super-secret-token-123')).toBe(false);
    expect(verifyRevalidateSecret('short', 'super-secret-token-123')).toBe(false);
    expect(verifyRevalidateSecret('', 'super-secret-token-123')).toBe(false);
    expect(verifyRevalidateSecret(null, 'super-secret-token-123')).toBe(false);
    expect(verifyRevalidateSecret('super-secret-token-123', '')).toBe(false);
  });

  it('builds deduplicated revalidation paths', () => {
    expect(
      buildRevalidatePaths({
        slug: 'review-homestay-da-nang',
        oldSlug: 'review-homestay-da-nang',
        categorySlug: 'cam-nang-review',
      }),
    ).toEqual([
      '/',
      '/bai-viet/review-homestay-da-nang',
      '/danh-muc/cam-nang-review',
      '/sitemap.xml',
    ]);
  });
});

const MOCK_SECRET = 'mock-revalidate-secret-placeholder-32-chars';

describe('POST /api/revalidate', () => {
  beforeEach(() => {
    revalidatePathMock.mockReset();
    vi.stubEnv('REVALIDATE_SECRET', MOCK_SECRET);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('returns 500 when REVALIDATE_SECRET is not configured', async () => {
    vi.stubEnv('REVALIDATE_SECRET', '');

    const response = await POST(
      makeRequest({ slug: 'review-homestay-da-nang' }, 'any-secret'),
    );

    expect(response.status).toBe(500);
    expect(revalidatePathMock).not.toHaveBeenCalled();
  });

  it('returns 401 when x-revalidate-secret header is missing or invalid', async () => {
    const missingRes = await POST(makeRequest({ slug: 'review-homestay-da-nang' }));
    expect(missingRes.status).toBe(401);

    const wrongRes = await POST(
      makeRequest({ slug: 'review-homestay-da-nang' }, 'wrong-secret'),
    );
    expect(wrongRes.status).toBe(401);
    expect(revalidatePathMock).not.toHaveBeenCalled();
  });

  it('returns 400 for malformed JSON or invalid Zod payload', async () => {
    const badJsonRes = await POST(makeRequest('{ invalid json', MOCK_SECRET));
    expect(badJsonRes.status).toBe(400);

    const badSlugRes = await POST(
      makeRequest({ slug: 'Invalid Slug Tiếng Việt' }, MOCK_SECRET),
    );
    expect(badSlugRes.status).toBe(400);

    const missingSlugRes = await POST(
      makeRequest({ categorySlug: 'review-khu-vuc' }, MOCK_SECRET),
    );
    expect(missingSlugRes.status).toBe(400);
    expect(revalidatePathMock).not.toHaveBeenCalled();
  });

  it('revalidates /, /bai-viet/[slug], and /sitemap.xml for minimal payload', async () => {
    const response = await POST(
      makeRequest({ slug: 'review-homestay-da-nang' }, MOCK_SECRET),
    );

    expect(response.status).toBe(200);
    const json = (await response.json()) as { revalidated: boolean; paths: string[] };
    expect(json.revalidated).toBe(true);
    expect(json.paths).toEqual([
      '/',
      '/bai-viet/review-homestay-da-nang',
      '/sitemap.xml',
    ]);
    expect(revalidatePathMock).toHaveBeenCalledTimes(3);
    expect(revalidatePathMock).toHaveBeenNthCalledWith(1, '/');
    expect(revalidatePathMock).toHaveBeenNthCalledWith(2, '/bai-viet/review-homestay-da-nang');
    expect(revalidatePathMock).toHaveBeenNthCalledWith(3, '/sitemap.xml');
  });

  it('revalidates oldSlug and categorySlug when provided', async () => {
    const response = await POST(
      makeRequest(
        {
          slug: 'homestay-gan-bien-my-khe-da-nang',
          oldSlug: 'homestay-my-khe-cu',
          categorySlug: 'review-khu-vuc',
        },
        MOCK_SECRET,
      ),
    );

    expect(response.status).toBe(200);
    const json = (await response.json()) as { revalidated: boolean; paths: string[] };
    expect(json.paths).toEqual([
      '/',
      '/bai-viet/homestay-gan-bien-my-khe-da-nang',
      '/bai-viet/homestay-my-khe-cu',
      '/danh-muc/review-khu-vuc',
      '/sitemap.xml',
    ]);
    expect(revalidatePathMock).toHaveBeenCalledTimes(5);
  });
});
