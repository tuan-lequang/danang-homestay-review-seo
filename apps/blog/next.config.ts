import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@danang/shared', '@danang/db'],
};

export default nextConfig;
