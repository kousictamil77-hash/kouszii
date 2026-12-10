import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/session';
import { changeAdminPassword } from '@/lib/auth/serverAuthStore';
import { recordAdminAuditLog } from '@/lib/analytics/serverAnalyticsStore';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const { currentPassword, newPassword } = body || {};

    if (
      !currentPassword ||
      typeof currentPassword !== 'string' ||
      !newPassword ||
      typeof newPassword !== 'string'
    ) {
      return NextResponse.json(
        { success: false, error: 'Current and new passwords are required.' },
        { status: 400 }
      );
    }

    const result = await changeAdminPassword({
      adminEmail: auth.session.email,
      currentPassword,
      newPassword,
    });

    if (!result.ok) {
      await recordAdminAuditLog({
        action: 'Admin password change',
        admin_email: auth.session.email,
        status: 'failed',
        details: result.error,
      });
      return NextResponse.json(
        { success: false, error: result.error },
        { status: result.status }
      );
    }

    await recordAdminAuditLog({
      action: 'Admin password changed',
      admin_email: auth.session.email,
      status: 'success',
      details: 'Administrator password updated securely with scrypt hash.',
    });

    return NextResponse.json({
      success: true,
      message: 'Administrator password updated for active server instance. (Update ADMIN_PASSWORD in Vercel env vars for cold starts.)',
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update password.' },
      { status: 500 }
    );
  }
}
