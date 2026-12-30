import { createHmac, timingSafeEqual } from 'node:crypto';
import { getAuthSecret } from '../env';

export const SESSION_COOKIE_NAME = 'danang_cms_session';
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionPayload {
  sub: string;
  iat: number;
  exp: number;
  pv: string;
}

export interface SessionCookieOptions {
  httpOnly: true;
  sameSite: 'lax';
  secure: boolean;
  path: '/';
  maxAge: number;
}

export function computePasswordVersion(passwordHash: string, secret?: string): string {
  const key = secret ?? getAuthSecret();
  return createHmac('sha256', key)
    .update(`pv:${passwordHash}`)
    .digest('base64url')
    .slice(0, 24);
}

export function verifyPasswordVersion(
  tokenPasswordVersion: string,
  currentPasswordHash: string,
  secret?: string,
): boolean {
  const expected = computePasswordVersion(currentPasswordHash, secret);
  const left = Buffer.from(tokenPasswordVersion, 'utf8');
  const right = Buffer.from(expected, 'utf8');
  if (left.length !== right.length) {
    return false;
  }
  return timingSafeEqual(left, right);
}

function signEncodedPayload(encodedPayload: string, secret: string): string {
  return createHmac('sha256', secret).update(encodedPayload).digest('base64url');
}

export function createSessionToken(params: {
  userId: string;
  passwordHash: string;
  nowSeconds?: number;
  ttlSeconds?: number;
  secret?: string;
}): string {
  const key = params.secret ?? getAuthSecret();
  const iat = Math.floor(params.nowSeconds ?? Date.now() / 1000);
  const ttl = params.ttlSeconds ?? SESSION_MAX_AGE_SECONDS;
  const payload: SessionPayload = {
    sub: params.userId,
    iat,
    exp: iat + ttl,
    pv: computePasswordVersion(params.passwordHash, key),
  };

  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signEncodedPayload(encodedPayload, key);
  return `${encodedPayload}.${signature}`;
}

export function verifySessionToken(
  token: string,
  options: { nowSeconds?: number; secret?: string } = {},
): SessionPayload | null {
  if (!token || typeof token !== 'string') {
    return null;
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }

  const encodedPayload = parts[0];
  const providedSig = parts[1];
  if (!encodedPayload || !providedSig) {
    return null;
  }

  let key: string;
  try {
    key = options.secret ?? getAuthSecret();
  } catch {
    return null;
  }

  const expectedSig = signEncodedPayload(encodedPayload, key);
  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');

  if (providedBuf.length !== expectedBuf.length || !timingSafeEqual(providedBuf, expectedBuf)) {
    return null;
  }

  try {
    const raw = Buffer.from(encodedPayload, 'base64url').toString('utf8');
    const parsed = JSON.parse(raw) as Partial<SessionPayload>;

    if (
      typeof parsed.sub !== 'string' ||
      parsed.sub.trim().length === 0 ||
      typeof parsed.pv !== 'string' ||
      parsed.pv.trim().length === 0 ||
      typeof parsed.iat !== 'number' ||
      typeof parsed.exp !== 'number' ||
      !Number.isFinite(parsed.iat) ||
      !Number.isFinite(parsed.exp)
    ) {
      return null;
    }

    const nowSeconds = Math.floor(options.nowSeconds ?? Date.now() / 1000);
    if (parsed.exp <= nowSeconds) {
      return null;
    }

    return {
      sub: parsed.sub,
      iat: parsed.iat,
      exp: parsed.exp,
      pv: parsed.pv,
    };
  } catch {
    return null;
  }
}

export function buildSessionCookieOptions(
  nodeEnv: string | undefined = process.env.NODE_ENV,
): SessionCookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: nodeEnv === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  };
}

export function buildClearSessionCookieOptions(
  nodeEnv: string | undefined = process.env.NODE_ENV,
): SessionCookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: nodeEnv === 'production',
    path: '/',
    maxAge: 0,
  };
}

export function sanitizeNextPath(raw: string | null | undefined, fallback = '/posts'): string {
  if (!raw) {
    return fallback;
  }
  const trimmed = raw.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/\\') ||
    /[\r\n]/.test(trimmed) ||
    trimmed === '/login' ||
    trimmed.startsWith('/login?')
  ) {
    return fallback;
  }
  return trimmed;
}
