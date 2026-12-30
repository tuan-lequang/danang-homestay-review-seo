import type { Database } from '@danang/db';
import { MEDIA_LIMITS } from '@danang/shared';
import { describe, expect, it, vi } from 'vitest';
import type { SessionUser } from '@/lib/auth/guards';
import {
  detectImageMimeFromBuffer,
  validateMediaUploadInput,
} from '@/lib/media/validation';
import { uploadCmsMedia } from '@/lib/services/media';

const SAMPLE_JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
const SAMPLE_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);
const SAMPLE_WEBP = Buffer.from([
  0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20,
]);
const SAMPLE_SVG = Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
  'utf8',
);

describe('Media upload server-side validation (MIME, magic bytes, size, SVG, alt)', () => {
  it('accepts valid JPEG, PNG, and WebP buffers with mandatory alt text', () => {
    expect(detectImageMimeFromBuffer(SAMPLE_JPEG)).toBe('image/jpeg');
    expect(detectImageMimeFromBuffer(SAMPLE_PNG)).toBe('image/png');
    expect(detectImageMimeFromBuffer(SAMPLE_WEBP)).toBe('image/webp');

    const jpegRes = validateMediaUploadInput({
      buffer: SAMPLE_JPEG,
      claimedMimeType: 'image/jpeg',
      filename: 'my-khe.jpg',
      altText: 'Phòng homestay gần biển Mỹ Khê',
    });
    expect(jpegRes.ok).toBe(true);

    const pngRes = validateMediaUploadInput({
      buffer: SAMPLE_PNG,
      claimedMimeType: 'image/png',
      filename: 'son-tra.png',
      altText: 'Ban công nhìn ra bán đảo Sơn Trà',
    });
    expect(pngRes.ok).toBe(true);

    const webpRes = validateMediaUploadInput({
      buffer: SAMPLE_WEBP,
      claimedMimeType: 'image/webp',
      filename: 'an-thuong.webp',
      altText: 'Không gian bếp homestay khu An Thượng',
    });
    expect(webpRes.ok).toBe(true);
  });

  it('blocks raw SVG files and SVG payloads spoofed as JPEG', () => {
    const rawSvg = validateMediaUploadInput({
      buffer: SAMPLE_SVG,
      claimedMimeType: 'image/svg+xml',
      filename: 'icon.svg',
      altText: 'Icon homestay',
    });
    expect(rawSvg.ok).toBe(false);
    if (!rawSvg.ok) {
      expect(rawSvg.status).toBe(400);
      expect(rawSvg.error).toMatch(/SVG/i);
    }

    const spoofedSvg = validateMediaUploadInput({
      buffer: SAMPLE_SVG,
      claimedMimeType: 'image/jpeg',
      filename: 'malicious.jpg',
      altText: 'Ảnh giả mạo',
    });
    expect(spoofedSvg.ok).toBe(false);
    if (!spoofedSvg.ok) {
      expect(spoofedSvg.status).toBe(400);
      expect(spoofedSvg.error).toMatch(/SVG/i);
    }
  });

  it('rejects empty files, files over 5MB, invalid signatures, and missing alt text', () => {
    const emptyRes = validateMediaUploadInput({
      buffer: Buffer.alloc(0),
      claimedMimeType: 'image/jpeg',
      altText: 'Ảnh rỗng',
    });
    expect(emptyRes.ok).toBe(false);

    const oversized = Buffer.alloc(MEDIA_LIMITS.MAX_FILE_SIZE_BYTES + 1);
    SAMPLE_JPEG.copy(oversized, 0);
    const overRes = validateMediaUploadInput({
      buffer: oversized,
      claimedMimeType: 'image/jpeg',
      altText: 'Ảnh quá dung lượng',
    });
    expect(overRes.ok).toBe(false);
    if (!overRes.ok) {
      expect(overRes.status).toBe(413);
    }

    const fakePng = validateMediaUploadInput({
      buffer: Buffer.from('not-really-a-png-file-contents', 'utf8'),
      claimedMimeType: 'image/png',
      filename: 'fake.png',
      altText: 'Ảnh không hợp lệ',
    });
    expect(fakePng.ok).toBe(false);

    const missingAlt = validateMediaUploadInput({
      buffer: SAMPLE_PNG,
      claimedMimeType: 'image/png',
      filename: 'homestay.png',
      altText: '   ',
    });
    expect(missingAlt.ok).toBe(false);
    if (!missingAlt.ok) {
      expect(missingAlt.error).toMatch(/alt/i);
    }
  });

  it('uploads valid image via Cloudinary stream and persists media record with session actor', async () => {
    const actor: SessionUser = {
      id: '22222222-2222-4222-8222-222222222222',
      email: 'editor@example.com',
      name: 'Marketing Editor',
      role: 'EDITOR',
      isActive: true,
    };

    const mockUploader = vi.fn().mockResolvedValue({
      url: 'https://res.cloudinary.com/example/image/upload/v1/danang-homestay/abc.webp',
      storageKey: 'danang-homestay/abc',
      width: 1200,
      height: 800,
      sizeBytes: SAMPLE_WEBP.byteLength,
    });

    let insertedValues: Record<string, unknown> | null = null;
    const mockDb = {
      insert: vi.fn(() => ({
        values: vi.fn((vals: Record<string, unknown>) => {
          insertedValues = vals;
          return {
            returning: vi.fn().mockResolvedValue([
              {
                id: '99999999-9999-4999-8999-999999999999',
                ...vals,
                createdAt: new Date('2026-12-30T10:00:00Z'),
              },
            ]),
          };
        }),
      })),
    } as unknown as Database;

    const record = await uploadCmsMedia(
      {
        buffer: SAMPLE_WEBP,
        claimedMimeType: 'image/webp',
        filename: 'view-bien.webp',
        altText: 'Phòng homestay có ban công view biển Đà Nẵng',
      },
      actor,
      { db: mockDb, uploadToCloudinary: mockUploader },
    );

    expect(mockUploader).toHaveBeenCalledTimes(1);
    expect(insertedValues).toMatchObject({
      uploadedBy: actor.id,
      mimeType: 'image/webp',
      altText: 'Phòng homestay có ban công view biển Đà Nẵng',
      storageKey: 'danang-homestay/abc',
    });
    expect(record.url).toContain('res.cloudinary.com');
    expect(record.uploadedBy).toBe(actor.id);
  });

  it('rejects invalid file before calling Cloudinary uploader', async () => {
    const actor: SessionUser = {
      id: '22222222-2222-4222-8222-222222222222',
      email: 'editor@example.com',
      name: 'Marketing Editor',
      role: 'EDITOR',
      isActive: true,
    };

    const mockUploader = vi.fn();
    await expect(
      uploadCmsMedia(
        {
          buffer: SAMPLE_SVG,
          claimedMimeType: 'image/svg+xml',
          filename: 'bad.svg',
          altText: 'SVG',
        },
        actor,
        { uploadToCloudinary: mockUploader },
      ),
    ).rejects.toThrow(/SVG/i);

    expect(mockUploader).not.toHaveBeenCalled();
  });
});
