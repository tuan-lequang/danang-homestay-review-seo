function base64UrlToBytes(input: string): Uint8Array<ArrayBuffer> | null {
  try {
    const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (normalized.length % 4)) % 4;
    const padded = normalized + '='.repeat(padLength);
    const binary = atob(padded);
    const buffer = new ArrayBuffer(binary.length);
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

export async function verifyEdgeSessionToken(
  token: string | undefined,
  options: { secret?: string; nowSeconds?: number } = {},
): Promise<boolean> {
  if (!token) {
    return false;
  }

  const secret = (options.secret ?? process.env.AUTH_SECRET ?? '').trim();
  if (secret.length < 32) {
    return false;
  }

  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return false;
  }

  const [encodedPayload, encodedSig] = parts;
  const sigBytes = base64UrlToBytes(encodedSig);
  const payloadBytes = base64UrlToBytes(encodedPayload);
  if (!sigBytes || !payloadBytes) {
    return false;
  }

  try {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify'],
    );
    const valid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      encoder.encode(encodedPayload),
    );
    if (!valid) {
      return false;
    }

    const decoded = new TextDecoder().decode(payloadBytes);
    const payload = JSON.parse(decoded) as { sub?: unknown; exp?: unknown; pv?: unknown };
    const nowSeconds = Math.floor(options.nowSeconds ?? Date.now() / 1000);
    return (
      typeof payload.sub === 'string' &&
      payload.sub.length > 0 &&
      typeof payload.pv === 'string' &&
      payload.pv.length > 0 &&
      typeof payload.exp === 'number' &&
      payload.exp > nowSeconds
    );
  } catch {
    return false;
  }
}
