import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/session';
import {
  addCustomNutritionFood,
  deleteCustomNutritionFood,
  listAdminNutritionCatalog,
} from '@/lib/admin/serverExercisesStore';
import { recordAdminAuditLog } from '@/lib/analytics/serverAnalyticsStore';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  const foods = listAdminNutritionCatalog();
  return NextResponse.json(
    {
      success: true,
      foods,
      count: foods.length,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

export async function POST(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    if (!body?.name || typeof body.name !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Food name is required.' },
        { status: 400 }
      );
    }

    const created = addCustomNutritionFood({
      name: body.name,
      calories_per_100g: Number(body.calories_per_100g) || 0,
      protein_per_100g: Number(body.protein_per_100g) || 0,
      carbs_per_100g: Number(body.carbs_per_100g) || 0,
      fat_per_100g: Number(body.fat_per_100g) || 0,
    });

    await recordAdminAuditLog({
      action: 'Nutrition record added',
      admin_email: auth.session.email,
      target: created.name,
      status: 'success',
    });

    return NextResponse.json({ success: true, data: created });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to add nutrition record.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) {
    return NextResponse.json(
      { success: false, error: 'Food record ID is required.' },
      { status: 400 }
    );
  }

  const deleted = deleteCustomNutritionFood(id);
  if (!deleted) {
    return NextResponse.json(
      { success: false, error: 'Built-in reference foods cannot be deleted (only custom entries).' },
      { status: 400 }
    );
  }

  await recordAdminAuditLog({
    action: 'Nutrition record deleted',
    admin_email: auth.session.email,
    target: id,
    status: 'success',
  });

  return NextResponse.json({ success: true });
}
