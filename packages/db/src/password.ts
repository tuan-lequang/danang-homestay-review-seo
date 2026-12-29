import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const SCRYPT_KEY_LENGTH = 64;
const SCRYPT_SALT_BYTES = 16;
const SCRYPT_PREFIX = 'scrypt';
const HEX_REGEX = /^[0-9a-f]+$/i;

/**
 * Hash a plaintext password using Node's built-in scrypt with a random salt.
 * Output format: `scrypt$<saltHex>$<derivedKeyHex>`.
 */
export function hashPassword(plainPassword: string): string {
  if (plainPassword.length === 0) {
    throw new Error('Password must not be empty.');
  }
  const salt = randomBytes(SCRYPT_SALT_BYTES).toString('hex');
  const derived = scryptSync(plainPassword, salt, SCRYPT_KEY_LENGTH).toString('hex');
  return `${SCRYPT_PREFIX}$${salt}$${derived}`;
}

/**
 * Verify a plaintext password against a stored `scrypt$<salt>$<hash>` string
 * using constant-time comparison.
 */
export function verifyPassword(plainPassword: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== SCRYPT_PREFIX) {
    return false;
  }

  const salt = parts[1];
  const expectedHex = parts[2];
  if (
    !salt ||
    !expectedHex ||
    salt.length < SCRYPT_SALT_BYTES * 2 ||
    expectedHex.length !== SCRYPT_KEY_LENGTH * 2 ||
    !HEX_REGEX.test(salt) ||
    !HEX_REGEX.test(expectedHex)
  ) {
    return false;
  }

  const expectedBuffer = Buffer.from(expectedHex, 'hex');
  if (expectedBuffer.length !== SCRYPT_KEY_LENGTH) {
    return false;
  }

  const actualBuffer = scryptSync(plainPassword, salt, SCRYPT_KEY_LENGTH);
  return timingSafeEqual(expectedBuffer, actualBuffer);
}
