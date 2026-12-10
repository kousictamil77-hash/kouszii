import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { SessionTokenPayload, signSessionToken, verifySessionTokenNode } from './crypto';
import {
  getSupabaseServiceClient,
  getUserRecordByEmail,
  isSessionTokenRevoked,
} from './serverAuthStore';
import { UserRole } from '@/lib/types';

export const SESSION_COOKIE_NAME = 'fp_session';
export const USER_SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days
export const ADMIN_SESSION_TTL_SECONDS = 2 * 60 * 60; // 2 hours

export function attachSessionCookie(
  res: NextResponse,
  user: { id: string; email: string; full_name: string; role: UserRole }
): SessionTokenPayload {
  const ttl =
    user.role === 'admin' ? ADMIN_SESSION_TTL_SECONDS : USER_SESSION_TTL_SECONDS;
  const { token, payload } = signSessionToken(user, ttl);

  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: ttl,
  });

  return payload;
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
    expires: new Date(0),
  });
}

export async function getVerifiedSession(
  req?: NextRequest
): Promise<SessionTokenPayload | null> {
  const token = req
    ? req.cookies.get(SESSION_COOKIE_NAME)?.value
    : cookies().get(SESSION_COOKIE_NAME)?.value;

  const decoded = verifySessionTokenNode(token);
  if (!decoded) return null;

  if (isSessionTokenRevoked(decoded.jti)) {
    return null;
  }

  // Re-verify role on the server against persisted store / database
  const serverRecord = await getUserRecordByEmail(decoded.email);
  if (serverRecord) {
    if (!serverRecord.active || serverRecord.role !== decoded.role) {
      return null;
    }
  } else if (decoded.role === 'admin') {
    // Admin must exist in initialized server store or Supabase admin profile
    const supaAdmin = getSupabaseServiceClient();
    if (!supaAdmin) return null;
    const { data: profile } = await supaAdmin
      .from('profiles')
      .select('role')
      .eq('email', decoded.email)
      .maybeSingle();
    if (!profile || profile.role !== 'admin') {
      return null;
    }
  }

  return decoded;
}

export async function requireAuthenticatedUser(
  req?: NextRequest
): Promise<
  | { ok: true; session: SessionTokenPayload }
  | { ok: false; response: NextResponse }
> {
  const session = await getVerifiedSession(req);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: 'Authentication required.' },
        { status: 401 }
      ),
    };
  }
  return { ok: true, session };
}

export async function requireAdmin(
  req?: NextRequest
): Promise<
  | { ok: true; session: SessionTokenPayload }
  | { ok: false; response: NextResponse }
> {
  const session = await getVerifiedSession(req);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: 'Administrator authentication required.' },
        { status: 401 }
      ),
    };
  }

  if (session.role !== 'admin') {
    return {
      ok: false,
      response: NextResponse.json(
        { success: false, error: 'Forbidden: Administrator role required.' },
        { status: 403 }
      ),
    };
  }

  return { ok: true, session };
}
