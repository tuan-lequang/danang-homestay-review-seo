import fs from 'node:fs';
import path from 'node:path';
import { loadEnvConfig } from '@next/env';

function findMonorepoRoot(startDir: string): string {
  let current = startDir;
  for (let depth = 0; depth < 4; depth += 1) {
    if (fs.existsSync(path.join(current, 'pnpm-workspace.yaml'))) {
      return current;
    }
    const parent = path.dirname(current);
    if (parent === current) {
      break;
    }
    current = parent;
  }
  return path.resolve(startDir, '../..');
}

/**
 * Ensures runtime server env vars (DATABASE_URL, REVALIDATE_SECRET, etc.) from the monorepo
 * root `.env` are loaded during `next start` as well as `next dev`, without overriding
 * already-set process environment variables (e.g. Vercel or app-local `.env.local`).
 */
export function register(): void {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    loadEnvConfig(findMonorepoRoot(process.cwd()));
  }
}
