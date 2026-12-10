import { NextResponse } from 'next/server';
import { attachSessionCookie } from '@/lib/auth/session';

export async function POST() {
  const guestUser = {
    id: 'demo-user-001',
    email: 'demo.athlete@smartfitness.org',
    full_name: 'Alex Rivera',
    role: 'user' as const,
  };

  const res = NextResponse.json({
    success: true,
    user: guestUser,
  });
  attachSessionCookie(res, guestUser);
  return res;
}
