import { hashPassword, verifyPassword } from '@danang/db';
import { describe, expect, it } from 'vitest';
import {
  canPerform,
  evaluateApiAuth,
  type StoredAuthUser,
} from '@/lib/auth/guards';
import { verifyEdgeSessionToken } from '@/lib/auth/edge-session';
import {
  buildLoginRateLimitKey,
  checkLoginRateLimit,
  clearLoginRateLimit,
  recordFailedLogin,
} from '@/lib/auth/rate-limit';
import {
  buildClearSessionCookieOptions,
  buildSessionCookieOptions,
  createSessionToken,
  sanitizeNextPath,
  verifySessionToken,
} from '@/lib/auth/session';
import { assertSafeAdminUpdate } from '@/lib/services/users';

const TEST_AUTH_SECRET = 'example_mock_auth_secret_at_least_32_chars_long';
const SAMPLE_PASSWORD = ['example', 'cms', 'pass', '2026'].join('-');

describe('CMS session cookies & HMAC token verification', () => {
  it('signs and verifies a valid session token and detects tampering or expiry', () => {
    const passwordHash = hashPassword(SAMPLE_PASSWORD);
    expect(verifyPassword(SAMPLE_PASSWORD, passwordHash)).toBe(true);

    const now = 1_800_000_000;
    const token = createSessionToken({
      userId: '11111111-1111-4111-8111-111111111111',
      passwordHash,
      nowSeconds: now,
      ttlSeconds: 3600,
      secret: TEST_AUTH_SECRET,
    });

    const verified = verifySessionToken(token, {
      nowSeconds: now + 60,
      secret: TEST_AUTH_SECRET,
    });
    expect(verified).not.toBeNull();
    expect(verified?.sub).toBe('11111111-1111-4111-8111-111111111111');

    // Tampered token signature must fail
    const tampered = `${token.slice(0, -1)}${token.endsWith('a') ? 'b' : 'a'}`;
    expect(
      verifySessionToken(tampered, { nowSeconds: now + 60, secret: TEST_AUTH_SECRET }),
    ).toBeNull();

    // Wrong secret must fail
    expect(
      verifySessionToken(token, {
        nowSeconds: now + 60,
        secret: 'example_different_mock_secret_at_least_32_chars',
      }),
    ).toBeNull();

    // Expired token must fail
    expect(
      verifySessionToken(token, { nowSeconds: now + 3601, secret: TEST_AUTH_SECRET }),
    ).toBeNull();
  });

  it('verifies Node-signed HMAC session tokens inside Edge Web Crypto middleware helper', async () => {
    const passwordHash = hashPassword(SAMPLE_PASSWORD);
    const now = 1_800_000_000;
    const token = createSessionToken({
      userId: '11111111-1111-4111-8111-111111111111',
      passwordHash,
      nowSeconds: now,
      ttlSeconds: 3600,
      secret: TEST_AUTH_SECRET,
    });

    await expect(
      verifyEdgeSessionToken(token, { secret: TEST_AUTH_SECRET, nowSeconds: now + 30 }),
    ).resolves.toBe(true);
    await expect(
      verifyEdgeSessionToken(token, { secret: TEST_AUTH_SECRET, nowSeconds: now + 3601 }),
    ).resolves.toBe(false);
    await expect(
      verifyEdgeSessionToken(`${token}tampered`, {
        secret: TEST_AUTH_SECRET,
        nowSeconds: now + 30,
      }),
    ).resolves.toBe(false);
  });

  it('sets HttpOnly, SameSite=Lax, and environment-aware Secure cookie flags', () => {
    const prodOpts = buildSessionCookieOptions('production');
    expect(prodOpts.httpOnly).toBe(true);
    expect(prodOpts.sameSite).toBe('lax');
    expect(prodOpts.secure).toBe(true);
    expect(prodOpts.maxAge).toBeGreaterThan(0);

    const devOpts = buildSessionCookieOptions('development');
    expect(devOpts.httpOnly).toBe(true);
    expect(devOpts.sameSite).toBe('lax');
    expect(devOpts.secure).toBe(false);

    const clearOpts = buildClearSessionCookieOptions('production');
    expect(clearOpts.maxAge).toBe(0);
    expect(clearOpts.httpOnly).toBe(true);
    expect(clearOpts.secure).toBe(true);
  });

  it('prevents open redirects on login next path', () => {
    expect(sanitizeNextPath('/posts/new')).toBe('/posts/new');
    expect(sanitizeNextPath('/posts?status=DRAFT')).toBe('/posts?status=DRAFT');
    expect(sanitizeNextPath('https://evil.example/phish')).toBe('/posts');
    expect(sanitizeNextPath('//evil.example/phish')).toBe('/posts');
    expect(sanitizeNextPath('/\\evil.example')).toBe('/posts');
    expect(sanitizeNextPath('/login?next=/posts')).toBe('/posts');
    expect(sanitizeNextPath(undefined)).toBe('/posts');
  });
});

describe('CMS server-side RBAC (ADMIN vs EDITOR) & session revocation', () => {
  const adminHash = hashPassword(SAMPLE_PASSWORD);
  const editorHash = hashPassword(`${SAMPLE_PASSWORD}-editor`);

  const adminUser: StoredAuthUser = {
    id: '11111111-1111-4111-8111-111111111111',
    email: 'admin@example.com',
    name: 'Admin',
    role: 'ADMIN',
    isActive: true,
    passwordHash: adminHash,
  };

  const editorUser: StoredAuthUser = {
    id: '22222222-2222-4222-8222-222222222222',
    email: 'editor@example.com',
    name: 'Editor',
    role: 'EDITOR',
    isActive: true,
    passwordHash: editorHash,
  };

  it('separates ADMIN and EDITOR permissions accurately', () => {
    expect(canPerform('ADMIN', 'users:manage')).toBe(true);
    expect(canPerform('ADMIN', 'posts:delete')).toBe(true);
    expect(canPerform('ADMIN', 'categories:manage')).toBe(true);
    expect(canPerform('ADMIN', 'tags:manage')).toBe(true);
    expect(canPerform('ADMIN', 'media:delete')).toBe(true);

    expect(canPerform('EDITOR', 'posts:read')).toBe(true);
    expect(canPerform('EDITOR', 'posts:write')).toBe(true);
    expect(canPerform('EDITOR', 'media:upload')).toBe(true);
    expect(canPerform('EDITOR', 'tags:create')).toBe(true);
    expect(canPerform('EDITOR', 'account:password')).toBe(true);

    expect(canPerform('EDITOR', 'posts:delete')).toBe(false);
    expect(canPerform('EDITOR', 'users:manage')).toBe(false);
    expect(canPerform('EDITOR', 'categories:manage')).toBe(false);
    expect(canPerform('EDITOR', 'tags:manage')).toBe(false);
    expect(canPerform('EDITOR', 'media:delete')).toBe(false);
  });

  it('returns 401 for missing/invalid/inactive/password-changed sessions and 403 for insufficient role', async () => {
    const now = 1_800_000_000;
    const editorToken = createSessionToken({
      userId: editorUser.id,
      passwordHash: editorUser.passwordHash,
      nowSeconds: now,
      secret: TEST_AUTH_SECRET,
    });
    const adminToken = createSessionToken({
      userId: adminUser.id,
      passwordHash: adminUser.passwordHash,
      nowSeconds: now,
      secret: TEST_AUTH_SECRET,
    });

    const usersById = new Map<string, StoredAuthUser>([
      [adminUser.id, adminUser],
      [editorUser.id, editorUser],
    ]);
    const findUserById = async (id: string) => usersById.get(id) ?? null;

    // 1. Unauthenticated -> 401
    const unauth = await evaluateApiAuth(undefined, 'posts:read', {
      findUserById,
      secret: TEST_AUTH_SECRET,
      nowSeconds: now + 10,
    });
    expect(unauth.ok).toBe(false);
    if (!unauth.ok) expect(unauth.response.status).toBe(401);

    // 2. EDITOR creating tag or writing post -> allowed
    const editorWrite = await evaluateApiAuth(editorToken, 'tags:create', {
      findUserById,
      secret: TEST_AUTH_SECRET,
      nowSeconds: now + 10,
    });
    expect(editorWrite.ok).toBe(true);
    if (editorWrite.ok) expect(editorWrite.user.role).toBe('EDITOR');

    // 3. EDITOR trying ADMIN-only actions -> 403 Forbidden
    for (const adminPerm of ['posts:delete', 'users:manage', 'categories:manage'] as const) {
      const denied = await evaluateApiAuth(editorToken, adminPerm, {
        findUserById,
        secret: TEST_AUTH_SECRET,
        nowSeconds: now + 10,
      });
      expect(denied.ok).toBe(false);
      if (!denied.ok) expect(denied.response.status).toBe(403);
    }

    // 4. ADMIN allowed ADMIN-only actions
    const adminAllowed = await evaluateApiAuth(adminToken, 'posts:delete', {
      findUserById,
      secret: TEST_AUTH_SECRET,
      nowSeconds: now + 10,
    });
    expect(adminAllowed.ok).toBe(true);

    // 5. Deactivated user session immediately revoked -> 401
    const inactiveAuth = await evaluateApiAuth(editorToken, 'posts:read', {
      findUserById: async () => ({ ...editorUser, isActive: false }),
      secret: TEST_AUTH_SECRET,
      nowSeconds: now + 10,
    });
    expect(inactiveAuth.ok).toBe(false);
    if (!inactiveAuth.ok) expect(inactiveAuth.response.status).toBe(401);

    // 6. Password change immediately revokes old tokens -> 401
    const rotatedHash = hashPassword(`${SAMPLE_PASSWORD}-rotated`);
    const postPasswordChange = await evaluateApiAuth(editorToken, 'posts:read', {
      findUserById: async () => ({ ...editorUser, passwordHash: rotatedHash }),
      secret: TEST_AUTH_SECRET,
      nowSeconds: now + 10,
    });
    expect(postPasswordChange.ok).toBe(false);
    if (!postPasswordChange.ok) expect(postPasswordChange.response.status).toBe(401);
  });

  it('protects against self-lockout and removing the last active ADMIN', () => {
    expect(() =>
      assertSafeAdminUpdate({
        actorId: adminUser.id,
        targetId: adminUser.id,
        currentRole: 'ADMIN',
        currentIsActive: true,
        nextRole: 'ADMIN',
        nextIsActive: false,
        activeAdminCount: 2,
      }),
    ).toThrow(/tự khóa/);

    expect(() =>
      assertSafeAdminUpdate({
        actorId: adminUser.id,
        targetId: adminUser.id,
        currentRole: 'ADMIN',
        currentIsActive: true,
        nextRole: 'EDITOR',
        nextIsActive: true,
        activeAdminCount: 1,
      }),
    ).toThrow(/ít nhất 1 tài khoản ADMIN/);

    expect(() =>
      assertSafeAdminUpdate({
        actorId: adminUser.id,
        targetId: '33333333-3333-4333-8333-333333333333',
        currentRole: 'ADMIN',
        currentIsActive: true,
        nextRole: 'EDITOR',
        nextIsActive: true,
        activeAdminCount: 2,
      }),
    ).not.toThrow();
  });

  it('throttles repeated failed login attempts and resets after success', () => {
    const key = buildLoginRateLimitKey('127.0.0.1', 'test-rate@example.com');
    const now = 1_800_000_000_000;
    clearLoginRateLimit(key);

    for (let i = 0; i < 10; i += 1) {
      expect(checkLoginRateLimit(key, now).allowed).toBe(true);
      recordFailedLogin(key, now);
    }

    const blocked = checkLoginRateLimit(key, now + 1000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    clearLoginRateLimit(key);
    expect(checkLoginRateLimit(key, now + 1000).allowed).toBe(true);
  });
});
