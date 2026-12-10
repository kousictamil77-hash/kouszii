import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/auth/session';
import { addManagedExercise, listManagedExercises } from '@/lib/admin/serverExercisesStore';
import { recordAdminAuditLog } from '@/lib/analytics/serverAnalyticsStore';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const difficulty = searchParams.get('difficulty');
    const query = searchParams.get('q')?.toLowerCase();

    const supabase = createServerSupabaseClient();

    if (supabase) {
      let dbQuery = supabase
        .from('exercises')
        .select(`
          *,
          category:categories(*)
        `);

      if (category && category !== 'all') {
        dbQuery = dbQuery.eq('category_id', category);
      }

      if (difficulty && difficulty !== 'all') {
        dbQuery = dbQuery.eq('difficulty', difficulty);
      }

      if (query) {
        dbQuery = dbQuery.ilike('name', `%${query}%`);
      }

      const { data, error } = await dbQuery.order('name');

      if (!error && data && data.length > 0) {
        return NextResponse.json({ success: true, data });
      }
    }

    // Filter persisted exercise catalog
    let filtered = [...listManagedExercises()];

    if (category && category !== 'all') {
      filtered = filtered.filter((e) => e.category_id === category || e.slug.includes(category));
    }

    if (difficulty && difficulty !== 'all') {
      filtered = filtered.filter((e) => e.difficulty === difficulty);
    }

    if (query) {
      filtered = filtered.filter((e) =>
        e.name.toLowerCase().includes(query) ||
        e.description.toLowerCase().includes(query) ||
        e.target_muscles.some((m) => m.toLowerCase().includes(query))
      );
    }

    return NextResponse.json({ success: true, data: filtered });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch exercises', data: listManagedExercises() },
      { status: 200 }
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const created = addManagedExercise(body);
    const supabase = createServerSupabaseClient();

    await recordAdminAuditLog({
      action: 'Exercise added',
      admin_email: auth.session.email,
      target: created.name,
      status: 'success',
    });

    if (supabase) {
      const { data, error } = await supabase.from('exercises').insert([created]).select().single();
      if (!error && data) {
        return NextResponse.json({ success: true, data });
      }
    }

    return NextResponse.json({ success: true, data: created });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
