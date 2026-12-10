import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/session';
import { getSiteSettings, listAllManagedUsers } from '@/lib/auth/serverAuthStore';
import { INITIAL_EXERCISES } from '@/lib/mockData';
import { VERIFIED_REFERENCE_FOODS } from '@/lib/nutrition/indianAndCommonFoods';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  const users = await listAllManagedUsers();
  const settings = getSiteSettings();

  return NextResponse.json(
    {
      success: true,
      admin: {
        id: auth.session.sub,
        email: auth.session.email,
        full_name: auth.session.full_name,
        role: auth.session.role,
      },
      stats: {
        totalUsers: users.length,
        activeUsers: users.filter((u) => u.active).length,
        adminAccounts: users.filter((u) => u.role === 'admin').length,
        totalExercises: INITIAL_EXERCISES.length,
        referenceFoods: VERIFIED_REFERENCE_FOODS.length,
      },
      settings,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
