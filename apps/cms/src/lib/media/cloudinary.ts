import type { AllowedImageMimeType } from '@danang/shared';
import { v2 as cloudinary } from 'cloudinary';
import { getCloudinaryConfig } from '../env';

export interface CloudinaryUploadResult {
  url: string;
  storageKey: string;
  width: number | null;
  height: number | null;
  sizeBytes: number;
}

function configureCloudinary(): void {
  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });
}

export async function uploadBufferToCloudinary(params: {
  buffer: Buffer;
  mimeType: AllowedImageMimeType;
  folder?: string;
}): Promise<CloudinaryUploadResult> {
  configureCloudinary();

  return new Promise<CloudinaryUploadResult>((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: params.folder ?? 'danang-homestay',
        resource_type: 'image',
        allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
        overwrite: false,
        unique_filename: true,
      },
      (error, result) => {
        if (error || !result?.secure_url || !result.public_id) {
          reject(new Error(error?.message || 'Tải ảnh lên Cloudinary thất bại.'));
          return;
        }

        resolve({
          url: result.secure_url,
          storageKey: result.public_id,
          width: typeof result.width === 'number' ? result.width : null,
          height: typeof result.height === 'number' ? result.height : null,
          sizeBytes: typeof result.bytes === 'number' ? result.bytes : params.buffer.byteLength,
        });
      },
    );

    uploadStream.end(params.buffer);
  });
}

export async function deleteFromCloudinary(storageKey: string): Promise<void> {
  configureCloudinary();
  await cloudinary.uploader.destroy(storageKey, { resource_type: 'image' });
}
