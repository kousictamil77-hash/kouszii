import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/session';
import { VERIFIED_REFERENCE_FOODS } from '@/lib/nutrition/indianAndCommonFoods';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  return NextResponse.json(
    {
      success: true,
      foods: VERIFIED_REFERENCE_FOODS,
      count: VERIFIED_REFERENCE_FOODS.length,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
