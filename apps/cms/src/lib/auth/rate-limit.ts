const WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const MAX_ATTEMPTS = 10;

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const globalForRateLimit = globalThis as unknown as {
  __cmsLoginRateLimit?: Map<string, RateLimitBucket>;
};

function getStore(): Map<string, RateLimitBucket> {
  if (!globalForRateLimit.__cmsLoginRateLimit) {
    globalForRateLimit.__cmsLoginRateLimit = new Map();
  }
  return globalForRateLimit.__cmsLoginRateLimit;
}

function pruneExpired(store: Map<string, RateLimitBucket>, now: number): void {
  if (store.size < 200) {
    return;
  }
  for (const [key, bucket] of store.entries()) {
    if (bucket.resetAt <= now) {
      store.delete(key);
    }
  }
}

export function buildLoginRateLimitKey(ip: string, email: string): string {
  return `${ip.trim().toLowerCase()}|${email.trim().toLowerCase()}`;
}

export function checkLoginRateLimit(
  key: string,
  now = Date.now(),
): { allowed: boolean; retryAfterSeconds: number } {
  const store = getStore();
  pruneExpired(store, now);
  const bucket = store.get(key);

  if (!bucket || bucket.resetAt <= now) {
    return { allowed: true, retryAfterSeconds: 0 };
  }

  if (bucket.count >= MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  return { allowed: true, retryAfterSeconds: 0 };
}

export function recordFailedLogin(key: string, now = Date.now()): void {
  const store = getStore();
  const bucket = store.get(key);

  if (!bucket || bucket.resetAt <= now) {
    store.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }

  bucket.count += 1;
}

export function clearLoginRateLimit(key: string): void {
  getStore().delete(key);
}
