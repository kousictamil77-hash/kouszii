import { NextRequest, NextResponse } from 'next/server';
import { authenticateAdminUser } from '@/lib/auth/serverAuthStore';
import { attachSessionCookie } from '@/lib/auth/session';
import {
  checkLoginRateLimit,
  clearLoginRateLimit,
  getClientIpFromHeaders,
  recordFailedLoginAttempt,
} from '@/lib/auth/rateLimit';
import {
  recordAdminAuditLog,
  recordAnalyticsEvent,
} from '@/lib/analytics/serverAnalyticsStore';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body || {};

    if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Administrator email and password are required.' },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();
    const ip = getClientIpFromHeaders(req.headers);
    const rateKey = `admin:${ip}:${cleanEmail}`;

    const rate = checkLoginRateLimit(rateKey);
    if (!rate.allowed) {
      await recordAdminAuditLog({
        action: 'Admin login rate-limited',
        admin_email: cleanEmail,
        status: 'blocked',
        details: `Rate limit exceeded from ${ip}`,
      });
      return NextResponse.json(
        {
          success: false,
          error: `Too many failed administrator login attempts. Try again in ${rate.retryAfterSeconds} seconds.`,
        },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const result = await authenticateAdminUser({ email: cleanEmail, password });
    if (!result.ok) {
      recordFailedLoginAttempt(rateKey);
      await recordAdminAuditLog({
        action: 'Admin login attempt',
        admin_email: cleanEmail,
        status: result.code === 'FORBIDDEN_ROLE' ? 'blocked' : 'failed',
        details: result.error,
      });
      return NextResponse.json(
        { success: false, code: result.code, error: result.error },
        { status: result.status }
      );
    }

    clearLoginRateLimit(rateKey);
    await recordAnalyticsEvent({ event_type: 'login', user_email: result.user.email, path: '/admin/login' });
    await recordAdminAuditLog({
      action: 'Admin login',
      admin_email: result.user.email,
      status: 'success',
      details: 'Authenticated via /admin/login',
    });

    const res = NextResponse.json(
      {
        success: true,
        user: result.user,
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
    attachSessionCookie(res, result.user);
    return res;
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Administrator authentication failed.' },
      { status: 500 }
    );
  }
}
