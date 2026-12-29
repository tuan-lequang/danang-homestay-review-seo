import { z } from 'zod';
import { MEDIA_LIMITS } from '../constants/enums.js';

export const mediaUploadSchema = z.object({
  mimeType: z.enum(MEDIA_LIMITS.ALLOWED_IMAGE_MIME_TYPES, {
    errorMap: () => ({
      message: 'Chỉ chấp nhận ảnh định dạng JPEG, PNG hoặc WebP',
    }),
  }),
  sizeBytes: z
    .number()
    .int()
    .positive('Dung lượng tệp phải lớn hơn 0')
    .max(
      MEDIA_LIMITS.MAX_FILE_SIZE_BYTES,
      'Dung lượng ảnh không được vượt quá 5MB',
    ),
  altText: z.string().trim().max(255).optional().default(''),
  width: z.number().int().positive().nullable().optional(),
  height: z.number().int().positive().nullable().optional(),
});

export type MediaUploadInput = z.input<typeof mediaUploadSchema>;
export type MediaUploadData = z.output<typeof mediaUploadSchema>;
