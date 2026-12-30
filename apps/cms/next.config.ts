import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnvConfig } from '@next/env';
import type { NextConfig } from 'next';

function resolveMonorepoRoot(): string {
  const fromCwd = path.resolve(process.cwd(), '../..');
  if (existsSync(path.join(fromCwd, 'pnpm-workspace.yaml'))) {
    return fromCwd;
  }
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  return path.resolve(currentDir, '../..');
}

const monorepoRoot = resolveMonorepoRoot();
if (
  existsSync(path.join(monorepoRoot, '.env')) ||
  existsSync(path.join(monorepoRoot, '.env.local'))
) {
  // Force reload so root monorepo .env overrides Next.js's earlier process.cwd() scan
  // while still preserving any real environment variables injected by Vercel/OS.
  loadEnvConfig(monorepoRoot, process.env.NODE_ENV !== 'production', console, true);
}

const nextConfig: NextConfig = {
  transpilePackages: ['@danang/shared', '@danang/db'],
  serverExternalPackages: ['cloudinary', 'pg'],
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};

export default nextConfig;
