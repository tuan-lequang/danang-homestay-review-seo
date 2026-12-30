const MIN_AUTH_SECRET_LENGTH = 32;

export function getAuthSecret(): string {
  const secret = process.env.AUTH_SECRET?.trim() ?? '';
  if (secret.length < MIN_AUTH_SECRET_LENGTH) {
    throw new Error(
      `AUTH_SECRET environment variable must be configured with at least ${MIN_AUTH_SECRET_LENGTH} characters.`,
    );
  }
  return secret;
}

export function getBlogUrl(): string {
  const raw =
    process.env.BLOG_URL?.trim() ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

export function getRevalidateConfig(): { blogUrl: string; secret: string } {
  return {
    blogUrl: getBlogUrl(),
    secret: process.env.REVALIDATE_SECRET?.trim() ?? '',
  };
}

export interface CloudinaryEnvConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

export function getCloudinaryConfig(): CloudinaryEnvConfig {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim() ?? '';
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim() ?? '';
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim() ?? '';

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      'Cloudinary chưa được cấu hình đầy đủ (cần CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET).',
    );
  }

  return { cloudName, apiKey, apiSecret };
}
