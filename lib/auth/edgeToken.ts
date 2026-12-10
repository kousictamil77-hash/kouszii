export interface EdgeSessionPayload {
  sub: string;
  email: string;
  full_name: string;
  role: 'user' | 'admin';
  jti: string;
  iat: number;
  exp: number;
}

const DEV_FALLBACK_KEY = 'fitplanner-dev-only-session-secret-change-in-prod';

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function getEdgeSessionSecret(): Promise<string> {
  const explicit = process.env.AUTH_SESSION_SECRET?.trim();
  if (explicit && !explicit.includes('replace-with')) {
    return explicit;
  }

  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (serviceKey && !serviceKey.includes('your-service-role-key')) {
    return sha256Hex(`fp-session:${serviceKey}`);
  }

  const adminPass = process.env.ADMIN_PASSWORD?.trim();
  if (adminPass && !adminPass.includes('replace-with')) {
    return sha256Hex(`fp-session:${adminPass}`);
  }

  return sha256Hex(DEV_FALLBACK_KEY);
}

function base64UrlToUint8Array(input: string): Uint8Array {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const raw = atob(base64);
  const arr = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) {
    arr[i] = raw.charCodeAt(i);
  }
  return arr;
}

export async function verifySessionTokenEdge(
  token: string | undefined | null
): Promise<EdgeSessionPayload | null> {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [headerPart, payloadPart, sigPart] = parts;
  if (!headerPart || !payloadPart || !sigPart) return null;

  try {
    const secret = await getEdgeSessionSecret();
    const key = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );

    const dataBytes = new TextEncoder().encode(`${headerPart}.${payloadPart}`);
    const expectedBuffer = await crypto.subtle.sign('HMAC', key, dataBytes);
    const expectedBytes = new Uint8Array(expectedBuffer);
    const sigBytes = base64UrlToUint8Array(sigPart);

    if (expectedBytes.length !== sigBytes.length) return null;
    let diff = 0;
    for (let i = 0; i < expectedBytes.length; i++) {
      diff |= expectedBytes[i] ^ sigBytes[i];
    }
    if (diff !== 0) return null;

    const jsonStr = new TextDecoder().decode(base64UrlToUint8Array(payloadPart));
    const decoded = JSON.parse(jsonStr) as EdgeSessionPayload;

    if (!decoded || !decoded.sub || !decoded.email || !decoded.exp) return null;
    if (decoded.role !== 'user' && decoded.role !== 'admin') return null;

    const now = Math.floor(Date.now() / 1000);
    if (decoded.exp <= now) return null;

    return decoded;
  } catch {
    return null;
  }
}
