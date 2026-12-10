import crypto from 'crypto';
import { UserRole } from '@/lib/types';

export interface SessionTokenPayload {
  sub: string;
  email: string;
  full_name: string;
  role: UserRole;
  jti: string;
  iat: number;
  exp: number;
}

const DEV_FALLBACK_KEY = 'fitplanner-dev-only-session-secret-change-in-prod';

export function getSessionSecret(): string {
  const explicit = process.env.AUTH_SESSION_SECRET?.trim();
  if (explicit && !explicit.includes('replace-with')) {
    return explicit;
  }

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (serviceKey && !serviceKey.includes('your-service-role-key')) {
    return crypto.createHash('sha256').update(`fp-session:${serviceKey}`).digest('hex');
  }

  const adminPass = process.env.ADMIN_PASSWORD?.trim();
  if (adminPass && !adminPass.includes('replace-with')) {
    return crypto.createHash('sha256').update(`fp-session:${adminPass}`).digest('hex');
  }

  return crypto.createHash('sha256').update(DEV_FALLBACK_KEY).digest('hex');
}

export function hashPassword(password: string, fixedSalt?: string): string {
  const salt = fixedSalt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!password || !storedHash || !storedHash.startsWith('scrypt$')) {
    return false;
  }
  const parts = storedHash.split('$');
  if (parts.length !== 3) return false;
  const [, salt, originalHex] = parts;
  if (!salt || !originalHex) return false;

  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const original = Buffer.from(originalHex, 'hex');
    if (derived.length !== original.length) return false;
    return crypto.timingSafeEqual(derived, original);
  } catch {
    return false;
  }
}

function toBase64Url(input: Buffer | string): string {
  const buf = typeof input === 'string' ? Buffer.from(input, 'utf8') : input;
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(input: string): Buffer {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  return Buffer.from(padded, 'base64');
}

export function signSessionToken(
  user: { id: string; email: string; full_name: string; role: UserRole },
  ttlSeconds: number
): { token: string; payload: SessionTokenPayload } {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionTokenPayload = {
    sub: user.id,
    email: user.email,
    full_name: user.full_name,
    role: user.role,
    jti: crypto.randomUUID(),
    iat: now,
    exp: now + ttlSeconds,
  };

  const headerPart = toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadPart = toBase64Url(JSON.stringify(payload));
  const data = `${headerPart}.${payloadPart}`;
  const sig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(data)
    .digest();
  const sigPart = toBase64Url(sig);

  return { token: `${data}.${sigPart}`, payload };
}

export function verifySessionTokenNode(token: string | undefined | null): SessionTokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerPart, payloadPart, sigPart] = parts;
  if (!headerPart || !payloadPart || !sigPart) return null;

  try {
    const data = `${headerPart}.${payloadPart}`;
    const expectedSig = crypto
      .createHmac('sha256', getSessionSecret())
      .update(data)
      .digest();
    const providedSig = fromBase64Url(sigPart);

    if (expectedSig.length !== providedSig.length) return null;
    if (!crypto.timingSafeEqual(expectedSig, providedSig)) return null;

    const decoded = JSON.parse(fromBase64Url(payloadPart).toString('utf8')) as SessionTokenPayload;
    if (!decoded || !decoded.sub || !decoded.email || !decoded.role || !decoded.exp) {
      return null;
    }

    const now = Math.floor(Date.now() / 1000);
    if (decoded.exp <= now) {
      return null;
    }

    if (decoded.role !== 'user' && decoded.role !== 'admin') {
      return null;
    }

    return decoded;
  } catch {
    return null;
  }
}
