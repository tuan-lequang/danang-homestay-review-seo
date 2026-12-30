import { MEDIA_LIMITS } from '@danang/shared';
import { requireApiSession } from '@/lib/auth/guards';
import { jsonCreated, jsonError, safeLogError } from '@/lib/http';
import { uploadCmsMedia } from '@/lib/services/media';
import { CmsServiceError } from '@/lib/services/posts';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const auth = await requireApiSession('media:upload');
  if (!auth.ok) {
    return auth.response;
  }

  try {
    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return jsonError('Vui lòng gửi tệp ảnh bằng multipart/form-data.', 400);
    }

    const fileEntry = formData.get('file');
    if (!(fileEntry instanceof File)) {
      return jsonError('Vui lòng chọn tệp ảnh để tải lên.', 400, {
        fieldErrors: { file: 'Chưa chọn tệp ảnh.' },
      });
    }

    if (fileEntry.size > MEDIA_LIMITS.MAX_FILE_SIZE_BYTES) {
      return jsonError('Dung lượng ảnh không được vượt quá 5MB.', 413, {
        fieldErrors: { file: 'Dung lượng tối đa là 5MB.' },
      });
    }

    const rawAlt = formData.get('altText') ?? formData.get('alt') ?? '';
    const altText = typeof rawAlt === 'string' ? rawAlt : '';

    const arrayBuffer = await fileEntry.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const mediaItem = await uploadCmsMedia(
      {
        buffer,
        claimedMimeType: fileEntry.type,
        filename: fileEntry.name,
        altText,
      },
      auth.user,
    );

    return jsonCreated({ media: mediaItem });
  } catch (error: unknown) {
    if (error instanceof CmsServiceError) {
      return jsonError(error.message, error.status, { fieldErrors: error.fieldErrors });
    }
    safeLogError('media-upload', error);
    return jsonError(
      error instanceof Error && error.message.startsWith('Cloudinary chưa được cấu hình')
        ? error.message
        : 'Không thể tải ảnh lên lúc này. Vui lòng kiểm tra cấu hình Cloudinary và thử lại.',
      500,
    );
  }
}
