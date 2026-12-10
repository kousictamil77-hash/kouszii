import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/session';
import { getSiteSettings, updateSiteSettings } from '@/lib/auth/serverAuthStore';
import { recordAdminAuditLog } from '@/lib/analytics/serverAnalyticsStore';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  return NextResponse.json(
    { success: true, settings: getSiteSettings() },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const updated = await updateSiteSettings({
      site_name: body?.site_name,
      allow_public_signup: body?.allow_public_signup,
      default_daily_calorie_goal:
        body?.default_daily_calorie_goal !== undefined
          ? Number(body.default_daily_calorie_goal)
          : undefined,
      default_daily_protein_goal:
        body?.default_daily_protein_goal !== undefined
          ? Number(body.default_daily_protein_goal)
          : undefined,
      maintenance_banner: body?.maintenance_banner,
      notify_on_new_user: body?.notify_on_new_user,
      notify_on_failed_login: body?.notify_on_failed_login,
    });

    await recordAdminAuditLog({
      action: 'Website settings updated',
      admin_email: auth.session.email,
      target: updated.site_name,
      status: 'success',
      details: `Signup=${updated.allow_public_signup ? 'Open' : 'Closed'}, Banner=${updated.maintenance_banner ? 'Set' : 'None'}`,
    });

    return NextResponse.json(
      { success: true, settings: updated },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update settings.' },
      { status: 500 }
    );
  }
}
