import { NextRequest, NextResponse } from 'next/server';
import { registerNormalUser } from '@/lib/auth/serverAuthStore';
import { attachSessionCookie } from '@/lib/auth/session';
import { recordAnalyticsEvent } from '@/lib/analytics/serverAnalyticsStore';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, password, fullName, role } = body || {};

    if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Email and password are required.' },
        { status: 400 }
      );
    }

    const result = await registerNormalUser({
      email,
      password,
      fullName: typeof fullName === 'string' ? fullName : undefined,
      requestedRole: typeof role === 'string' ? role : undefined,
    });

    if (!result.ok) {
      return NextResponse.json(
        { success: false, code: result.code, error: result.error },
        { status: result.status }
      );
    }

    await recordAnalyticsEvent({ event_type: 'register', user_email: result.user.email, path: '/auth/signup' });
    await recordAnalyticsEvent({ event_type: 'login', user_email: result.user.email, path: '/auth/signup' });

    const res = NextResponse.json({
      success: true,
      user: result.user,
    });
    attachSessionCookie(res, result.user);
    return res;
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Registration failed.' },
      { status: 500 }
    );
  }
}
