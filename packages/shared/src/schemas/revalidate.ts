import { z } from 'zod';
import { SLUG_REGEX } from '../seo/slugify.js';

const slugField = z
  .string()
  .trim()
  .min(1)
  .max(255)
  .regex(SLUG_REGEX, 'Slug không hợp lệ');

export const revalidatePayloadSchema = z.object({
  slug: slugField,
  oldSlug: slugField.optional(),
  categorySlug: slugField.optional(),
});

export type RevalidatePayload = z.infer<typeof revalidatePayloadSchema>;
