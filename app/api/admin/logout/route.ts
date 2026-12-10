import { NextRequest, NextResponse } from 'next/server';
import { clearSessionCookie, SESSION_COOKIE_NAME } from '@/lib/auth/session';
import { verifySessionTokenNode } from '@/lib/auth/crypto';
import { revokeSessionToken } from '@/lib/auth/serverAuthStore';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const decoded = verifySessionTokenNode(token);
  if (decoded) {
    revokeSessionToken(decoded.jti, decoded.exp);
  }

  const res = NextResponse.json(
    { success: true, message: 'Administrator session terminated.' },
    { headers: { 'Cache-Control': 'no-store' } }
  );
  clearSessionCookie(res);
  return res;
}
