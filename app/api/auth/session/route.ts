import { NextRequest, NextResponse } from 'next/server';
import { getVerifiedSession } from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const session = await getVerifiedSession(req);
  if (!session) {
    return NextResponse.json(
      { authenticated: false, user: null },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  return NextResponse.json(
    {
      authenticated: true,
      user: {
        id: session.sub,
        email: session.email,
        full_name: session.full_name,
        role: session.role,
      },
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
