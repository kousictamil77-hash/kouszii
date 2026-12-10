import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/session';
import {
  addManagedExercise,
  deleteManagedExercise,
  listManagedExercises,
  updateManagedExercise,
} from '@/lib/admin/serverExercisesStore';
import { recordAdminAuditLog } from '@/lib/analytics/serverAnalyticsStore';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  const exercises = listManagedExercises();
  return NextResponse.json(
    { success: true, exercises, count: exercises.length },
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
        { success: false, error: 'Exercise name is required.' },
        { status: 400 }
      );
    }

    const created = addManagedExercise(body);

    const supabase = createServerSupabaseClient();
    if (supabase) {
      try {
        await supabase.from('exercises').insert([created]);
      } catch {}
    }

    await recordAdminAuditLog({
      action: 'Exercise created',
      admin_email: auth.session.email,
      target: created.name,
      status: 'success',
      details: `Added exercise "${created.name}" (${created.difficulty})`,
    });

    return NextResponse.json({ success: true, data: created });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to add exercise.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const body = await req.json();
    const { id, ...patch } = body || {};
    if (!id || typeof id !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Exercise ID is required.' },
        { status: 400 }
      );
    }

    const updated = updateManagedExercise(id, patch);
    if (!updated) {
      return NextResponse.json(
        { success: false, error: 'Exercise not found.' },
        { status: 404 }
      );
    }

    const supabase = createServerSupabaseClient();
    if (supabase) {
      try {
        await supabase.from('exercises').update(patch).eq('id', id);
      } catch {}
    }

    await recordAdminAuditLog({
      action: 'Exercise updated',
      admin_email: auth.session.email,
      target: updated.name,
      status: 'success',
      details: `Updated exercise "${updated.name}"`,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update exercise.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Exercise ID is required.' },
        { status: 400 }
      );
    }

    const deleted = deleteManagedExercise(id);
    if (!deleted) {
      return NextResponse.json(
        { success: false, error: 'Exercise not found.' },
        { status: 404 }
      );
    }

    const supabase = createServerSupabaseClient();
    if (supabase) {
      try {
        await supabase.from('exercises').delete().eq('id', id);
      } catch {}
    }

    await recordAdminAuditLog({
      action: 'Exercise deleted',
      admin_email: auth.session.email,
      target: id,
      status: 'success',
      details: `Removed exercise ID ${id}`,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to delete exercise.' },
      { status: 500 }
    );
  }
}
