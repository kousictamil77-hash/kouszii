import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/session';
import { listAdminAuditLogs } from '@/lib/analytics/serverAnalyticsStore';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  const logs = await listAdminAuditLogs();
  return NextResponse.json(
    { success: true, logs },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
