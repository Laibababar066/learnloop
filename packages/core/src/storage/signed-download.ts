import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export interface DownloadClaims {
  resourceId: string;
  fileId: string;
  userId: string;
  expiresAt: number;
  nonce: string;
}

function signature(payload: string, secret: string): Buffer {
  return createHmac('sha256', secret).update(payload).digest();
}

export function createSignedDownloadToken(
  input: Omit<DownloadClaims, 'expiresAt' | 'nonce'>,
  options: { secret?: string; nowMs?: number; ttlSeconds?: number } = {},
): string {
  const secret = options.secret ?? process.env.FILE_SIGNING_SECRET;
  if (!secret || secret.length < 32) throw new Error('Download signing is not configured.');
  const claims: DownloadClaims = {
    ...input,
    expiresAt: Math.floor((options.nowMs ?? Date.now()) / 1000) + (options.ttlSeconds ?? 300),
    nonce: randomBytes(16).toString('base64url'),
  };
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
  return `${payload}.${signature(payload, secret).toString('base64url')}`;
}

export function verifySignedDownloadToken(
  token: string,
  options: { secret?: string; nowMs?: number } = {},
): DownloadClaims | null {
  const secret = options.secret ?? process.env.FILE_SIGNING_SECRET;
  if (!secret || secret.length < 32 || token.length > 2048) return null;
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  try {
    const supplied = Buffer.from(parts[1], 'base64url');
    const expected = signature(parts[0], secret);
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
    const claims = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as Partial<DownloadClaims>;
    if (
      typeof claims.resourceId !== 'string' ||
      typeof claims.fileId !== 'string' ||
      typeof claims.userId !== 'string' ||
      typeof claims.expiresAt !== 'number' ||
      typeof claims.nonce !== 'string' ||
      claims.expiresAt <= Math.floor((options.nowMs ?? Date.now()) / 1000)
    ) return null;
    return claims as DownloadClaims;
  } catch {
    return null;
  }
}