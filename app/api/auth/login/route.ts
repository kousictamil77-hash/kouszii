import { NextRequest, NextResponse } from 'next/server';
import { authenticateNormalUser } from '@/lib/auth/serverAuthStore';
import { attachSessionCookie } from '@/lib/auth/session';
import {
  checkLoginRateLimit,
  clearLoginRateLimit,
  getClientIpFromHeaders,
  recordFailedLoginAttempt,
} from '@/lib/auth/rateLimit';
import { recordAnalyticsEvent } from '@/lib/analytics/serverAnalyticsStore';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password } = body || {};

    if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Email and password are required.' },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();
    const ip = getClientIpFromHeaders(req.headers);
    const rateKey = `user:${ip}:${cleanEmail}`;

    const rate = checkLoginRateLimit(rateKey);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          success: false,
          error: `Too many failed login attempts. Try again in ${rate.retryAfterSeconds} seconds.`,
        },
        { status: 429, headers: { 'Retry-After': String(rate.retryAfterSeconds) } }
      );
    }

    const result = await authenticateNormalUser({ email: cleanEmail, password });
    if (!result.ok) {
      recordFailedLoginAttempt(rateKey);
      return NextResponse.json(
        { success: false, error: result.error },
        { status: result.status }
      );
    }

    clearLoginRateLimit(rateKey);
    await recordAnalyticsEvent({ event_type: 'login', user_email: result.user.email, path: '/auth/login' });

    const res = NextResponse.json({
      success: true,
      user: result.user,
    });
    attachSessionCookie(res, result.user);
    return res;
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Login failed.' },
      { status: 500 }
    );
  }
}
