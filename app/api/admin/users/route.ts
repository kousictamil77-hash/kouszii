import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/session';
import { listAllManagedUsers } from '@/lib/auth/serverAuthStore';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  const users = await listAllManagedUsers();
  return NextResponse.json(
    { success: true, users },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
