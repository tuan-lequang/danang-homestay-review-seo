import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnvConfig } from '@next/env';
import type { NextConfig } from 'next';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const monorepoRoot = path.resolve(currentDir, '../..');

// Load shared environment variables from monorepo root without overriding already-set values.
loadEnvConfig(
  monorepoRoot,
  process.env.NODE_ENV !== 'production',
  console,
  true,
);


const remotePatterns: NonNullable<NextConfig['images']>['remotePatterns'] = [
  {
    protocol: 'https',
    hostname: 'res.cloudinary.com',
    pathname: '/**',
  },
  {
    protocol: 'https',
    hostname: 'images.unsplash.com',
    pathname: '/**',
  },
];

const customMediaHostname = process.env.NEXT_PUBLIC_MEDIA_HOSTNAME?.trim();
if (customMediaHostname && /^[a-z0-9.-]+$/i.test(customMediaHostname)) {
  remotePatterns.push({
    protocol: 'https',
    hostname: customMediaHostname,
    pathname: '/**',
  });
}

const nextConfig: NextConfig = {
  transpilePackages: ['@danang/shared', '@danang/db'],
  images: {
    remotePatterns,
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        ],
      },
    ];
  },
};

export default nextConfig;
