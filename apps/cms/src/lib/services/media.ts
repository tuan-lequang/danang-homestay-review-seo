import { getDb, media, users, type Database } from '@danang/db';
import { count, desc, eq, ilike, or } from 'drizzle-orm';
import { z } from 'zod';
import type { SessionUser } from '../auth/guards';
import { formatZodError, safeLogWarn } from '../http';
import {
  deleteFromCloudinary,
  uploadBufferToCloudinary,
  type CloudinaryUploadResult,
} from '../media/cloudinary';
import { validateMediaUploadInput } from '../media/validation';
import { CmsServiceError } from './posts';

export interface MediaRecord {
  id: string;
  url: string;
  storageKey: string;
  altText: string;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  uploadedBy: string | null;
  uploaderName: string | null;
  createdAt: string;
}

export interface MediaListResult {
  items: MediaRecord[];
  total: number;
  page: number;
  pageSize: number;
}

export async function listCmsMedia(
  filters: { q?: string; page?: number; pageSize?: number } = {},
  db: Database = getDb(),
): Promise<MediaListResult> {
  const page = Math.max(1, Math.trunc(filters.page ?? 1));
  const pageSize = Math.min(60, Math.max(1, Math.trunc(filters.pageSize ?? 24)));
  const offset = (page - 1) * pageSize;

  const search = filters.q?.trim();
  const whereClause = search
    ? or(ilike(media.altText, `%${search}%`), ilike(media.storageKey, `%${search}%`))
    : undefined;

  const [rows, totalRows] = await Promise.all([
    db
      .select({
        id: media.id,
        url: media.url,
        storageKey: media.storageKey,
        altText: media.altText,
        mimeType: media.mimeType,
        sizeBytes: media.sizeBytes,
        width: media.width,
        height: media.height,
        uploadedBy: media.uploadedBy,
        uploaderName: users.name,
        createdAt: media.createdAt,
      })
      .from(media)
      .leftJoin(users, eq(media.uploadedBy, users.id))
      .where(whereClause)
      .orderBy(desc(media.createdAt))
      .limit(pageSize)
      .offset(offset),
    db.select({ total: count() }).from(media).where(whereClause),
  ]);

  return {
    items: rows.map((row) => ({
      id: row.id,
      url: row.url,
      storageKey: row.storageKey,
      altText: row.altText,
      mimeType: row.mimeType,
      sizeBytes: row.sizeBytes,
      width: row.width,
      height: row.height,
      uploadedBy: row.uploadedBy,
      uploaderName: row.uploaderName,
      createdAt: row.createdAt.toISOString(),
    })),
    total: Number(totalRows[0]?.total ?? 0),
    page,
    pageSize,
  };
}

export interface UploadMediaDeps {
  db?: Database;
  uploadToCloudinary?: (params: {
    buffer: Buffer;
    mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
    folder?: string;
  }) => Promise<CloudinaryUploadResult>;
}

export async function uploadCmsMedia(
  params: {
    buffer: Buffer;
    claimedMimeType?: string;
    filename?: string;
    altText?: string;
  },
  actor: SessionUser,
  deps: UploadMediaDeps = {},
): Promise<MediaRecord> {
  const validation = validateMediaUploadInput({
    buffer: params.buffer,
    claimedMimeType: params.claimedMimeType,
    filename: params.filename,
    altText: params.altText,
  });

  if (!validation.ok) {
    throw new CmsServiceError(validation.error, validation.status, validation.fieldErrors);
  }

  const uploader = deps.uploadToCloudinary ?? uploadBufferToCloudinary;
  const uploaded = await uploader({
    buffer: params.buffer,
    mimeType: validation.data.mimeType,
  });

  const db = deps.db ?? getDb();
  const [inserted] = await db
    .insert(media)
    .values({
      url: uploaded.url,
      storageKey: uploaded.storageKey,
      altText: validation.data.altText,
      mimeType: validation.data.mimeType,
      sizeBytes: validation.data.sizeBytes,
      width: uploaded.width,
      height: uploaded.height,
      uploadedBy: actor.id,
    })
    .returning();

  if (!inserted) {
    throw new CmsServiceError('Không thể lưu thông tin ảnh vào cơ sở dữ liệu.', 500);
  }

  return {
    id: inserted.id,
    url: inserted.url,
    storageKey: inserted.storageKey,
    altText: inserted.altText,
    mimeType: inserted.mimeType,
    sizeBytes: inserted.sizeBytes,
    width: inserted.width,
    height: inserted.height,
    uploadedBy: inserted.uploadedBy,
    uploaderName: actor.name,
    createdAt: inserted.createdAt.toISOString(),
  };
}

const updateAltSchema = z.object({
  altText: z
    .string()
    .trim()
    .min(1, 'Mô tả ảnh (alt) không được để trống')
    .max(255, 'Mô tả ảnh (alt) không vượt quá 255 ký tự'),
});

export async function updateCmsMediaAlt(
  mediaId: string,
  rawInput: unknown,
  db: Database = getDb(),
): Promise<MediaRecord> {
  const parsed = updateAltSchema.safeParse(rawInput);
  if (!parsed.success) {
    const formatted = formatZodError(parsed.error);
    throw new CmsServiceError(formatted.message, 400, formatted.fieldErrors);
  }

  const [updated] = await db
    .update(media)
    .set({ altText: parsed.data.altText })
    .where(eq(media.id, mediaId))
    .returning();

  if (!updated) {
    throw new CmsServiceError('Không tìm thấy ảnh cần cập nhật.', 404);
  }

  return {
    id: updated.id,
    url: updated.url,
    storageKey: updated.storageKey,
    altText: updated.altText,
    mimeType: updated.mimeType,
    sizeBytes: updated.sizeBytes,
    width: updated.width,
    height: updated.height,
    uploadedBy: updated.uploadedBy,
    uploaderName: null,
    createdAt: updated.createdAt.toISOString(),
  };
}

export async function deleteCmsMedia(
  mediaId: string,
  db: Database = getDb(),
): Promise<{ deletedId: string }> {
  const [existing] = await db
    .select({ id: media.id, storageKey: media.storageKey })
    .from(media)
    .where(eq(media.id, mediaId))
    .limit(1);

  if (!existing) {
    throw new CmsServiceError('Không tìm thấy ảnh cần xóa.', 404);
  }

  await db.delete(media).where(eq(media.id, mediaId));

  try {
    await deleteFromCloudinary(existing.storageKey);
  } catch (error: unknown) {
    safeLogWarn(
      'media-delete',
      `Deleted DB record ${existing.id} but Cloudinary destroy failed: ${error instanceof Error ? error.message : 'Unknown'}`,
    );
  }

  return { deletedId: existing.id };
}
