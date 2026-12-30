import {
  MEDIA_LIMITS,
  mediaUploadSchema,
  type AllowedImageMimeType,
} from '@danang/shared';
import { z } from 'zod';
import { formatZodError, type FieldErrors } from '../http';

export const cmsMediaUploadSchema = mediaUploadSchema.extend({
  altText: z
    .string()
    .trim()
    .min(1, 'Vui lòng nhập mô tả ảnh (alt) trước khi tải lên')
    .max(255, 'Mô tả ảnh (alt) không vượt quá 255 ký tự'),
});

const ALLOWED_MIME_SET: ReadonlySet<string> = new Set(MEDIA_LIMITS.ALLOWED_IMAGE_MIME_TYPES);

export function looksLikeSvgOrXml(buffer: Uint8Array): boolean {
  const sampleLength = Math.min(buffer.byteLength, 512);
  if (sampleLength === 0) {
    return false;
  }
  const headText = new TextDecoder('utf-8', { fatal: false })
    .decode(buffer.subarray(0, sampleLength))
    .replace(/^\uFEFF/, '')
    .trimStart()
    .toLowerCase();

  return (
    headText.startsWith('<svg') ||
    headText.startsWith('<?xml') ||
    headText.startsWith('<!doctype svg') ||
    headText.includes('<svg')
  );
}

export function detectImageMimeFromBuffer(buffer: Uint8Array): AllowedImageMimeType | null {
  if (buffer.byteLength < 3 || looksLikeSvgOrXml(buffer)) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.byteLength >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: RIFF....WEBP
  if (
    buffer.byteLength >= 12 &&
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return 'image/webp';
  }

  return null;
}

function normalizeClaimedMime(raw: string | undefined): string {
  const lowered = (raw ?? '').trim().toLowerCase();
  if (lowered === 'image/jpg') {
    return 'image/jpeg';
  }
  return lowered;
}

export type MediaValidationResult =
  | {
      ok: true;
      data: {
        mimeType: AllowedImageMimeType;
        sizeBytes: number;
        altText: string;
      };
    }
  | {
      ok: false;
      status: number;
      error: string;
      fieldErrors?: FieldErrors;
    };

export function validateMediaUploadInput(params: {
  buffer: Uint8Array;
  claimedMimeType?: string;
  filename?: string;
  altText?: string;
}): MediaValidationResult {
  const claimedMime = normalizeClaimedMime(params.claimedMimeType);
  const filename = (params.filename ?? '').trim().toLowerCase();

  if (
    claimedMime.includes('svg') ||
    filename.endsWith('.svg') ||
    looksLikeSvgOrXml(params.buffer)
  ) {
    return {
      ok: false,
      status: 400,
      error: 'Không cho phép tải lên tệp SVG vì lý do bảo mật. Chỉ chấp nhận ảnh JPEG, PNG hoặc WebP.',
      fieldErrors: { file: 'Không hỗ trợ tệp SVG.' },
    };
  }

  if (params.buffer.byteLength === 0) {
    return {
      ok: false,
      status: 400,
      error: 'Tệp ảnh trống, vui lòng chọn tệp khác.',
      fieldErrors: { file: 'Tệp ảnh trống.' },
    };
  }

  if (params.buffer.byteLength > MEDIA_LIMITS.MAX_FILE_SIZE_BYTES) {
    return {
      ok: false,
      status: 413,
      error: 'Dung lượng ảnh không được vượt quá 5MB.',
      fieldErrors: { file: 'Dung lượng tối đa là 5MB.' },
    };
  }

  if (claimedMime && claimedMime !== 'application/octet-stream' && !ALLOWED_MIME_SET.has(claimedMime)) {
    return {
      ok: false,
      status: 400,
      error: 'Chỉ chấp nhận ảnh định dạng JPEG, PNG hoặc WebP.',
      fieldErrors: { file: 'Định dạng tệp không được hỗ trợ.' },
    };
  }

  const detectedMime = detectImageMimeFromBuffer(params.buffer);
  if (!detectedMime) {
    return {
      ok: false,
      status: 400,
      error: 'Nội dung tệp không khớp định dạng ảnh JPEG, PNG hoặc WebP hợp lệ.',
      fieldErrors: { file: 'Chữ ký tệp ảnh không hợp lệ.' },
    };
  }

  const parsed = cmsMediaUploadSchema.safeParse({
    mimeType: detectedMime,
    sizeBytes: params.buffer.byteLength,
    altText: params.altText ?? '',
  });

  if (!parsed.success) {
    const formatted = formatZodError(parsed.error);
    return {
      ok: false,
      status: 400,
      error: formatted.message,
      fieldErrors: formatted.fieldErrors,
    };
  }

  return {
    ok: true,
    data: {
      mimeType: parsed.data.mimeType,
      sizeBytes: parsed.data.sizeBytes,
      altText: parsed.data.altText,
    },
  };
}
