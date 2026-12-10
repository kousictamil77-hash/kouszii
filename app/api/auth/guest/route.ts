import { NextResponse } from 'next/server';
import { attachSessionCookie } from '@/lib/auth/session';
import { recordAnalyticsEvent } from '@/lib/analytics/serverAnalyticsStore';

export async function POST() {
  const guestUser = {
    id: 'demo-user-001',
    email: 'demo.athlete@smartfitness.org',
    full_name: 'Alex Rivera',
    role: 'user' as const,
  };

  await recordAnalyticsEvent({ event_type: 'login', user_email: guestUser.email, path: '/auth/login' });

  const res = NextResponse.json({
    success: true,
    user: guestUser,
  });
  attachSessionCookie(res, guestUser);
  return res;
}
