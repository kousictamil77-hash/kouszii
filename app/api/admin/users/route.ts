import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/session';
import { listAllManagedUsers } from '@/lib/auth/serverAuthStore';
import { buildAdminAnalyticsSummary } from '@/lib/analytics/serverAnalyticsStore';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get('q') || '').toLowerCase().trim();
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const pageSize = Math.max(5, Math.min(50, Number(searchParams.get('pageSize')) || 10));

  const users = await listAllManagedUsers();
  const analytics = await buildAdminAnalyticsSummary({ range: '30d', users });

  const enriched = users.map((u) => {
    const act = analytics.userActivityCounts[u.email.toLowerCase()] || {
      logins: 0,
      pageViews: 0,
      workouts: 0,
      foodScans: 0,
      lastActiveAt: null,
    };
    return {
      ...u,
      last_login_at: u.last_login_at || act.lastActiveAt || null,
      activity: {
        logins: act.logins,
        pageViews: act.pageViews,
        workouts: act.workouts,
        foodScans: act.foodScans,
      },
    };
  });

  const filtered = q
    ? enriched.filter(
        (u) =>
          u.full_name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.role.toLowerCase().includes(q)
      )
    : enriched;

  filtered.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return NextResponse.json(
    {
      success: true,
      users: paginated,
      total,
      page: safePage,
      pageSize,
      totalPages,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
