import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/session';
import { getSiteSettings, listAllManagedUsers } from '@/lib/auth/serverAuthStore';
import { buildAdminAnalyticsSummary } from '@/lib/analytics/serverAnalyticsStore';
import { listAdminNutritionCatalog, listManagedExercises } from '@/lib/admin/serverExercisesStore';
import { AnalyticsRange } from '@/lib/types';

export const dynamic = 'force-dynamic';

const VALID_RANGES: AnalyticsRange[] = ['today', '7d', '30d', '12m'];

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const rawRange = (searchParams.get('range') || '7d') as AnalyticsRange;
  const range: AnalyticsRange = VALID_RANGES.includes(rawRange) ? rawRange : '7d';

  const users = await listAllManagedUsers();
  const settings = getSiteSettings();
  const exercises = listManagedExercises();
  const nutritionCatalog = listAdminNutritionCatalog();
  const analytics = await buildAdminAnalyticsSummary({ range, users });

  return NextResponse.json(
    {
      success: true,
      range,
      admin: {
        id: auth.session.sub,
        email: auth.session.email,
        full_name: auth.session.full_name,
        role: auth.session.role,
      },
      stats: {
        ...analytics.kpis,
        activeUsers: users.filter((u) => u.active).length,
        totalExercises: exercises.length,
        referenceFoods: nutritionCatalog.length,
      },
      series: analytics.series,
      monthlyTraffic: analytics.monthlyTraffic,
      settings,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
