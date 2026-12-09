import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await req.json();
    const { weight_grams, portion_multiplier, totals, meal_type } = body || {};

    const supabase = createServerSupabaseClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data, error } = await supabase
          .from('food_logs')
          .update({
            ...(meal_type ? { meal_type } : {}),
            ...(weight_grams ? { weight_grams: Number(weight_grams) } : {}),
            ...(portion_multiplier ? { portion_multiplier: Number(portion_multiplier) } : {}),
            ...(totals ? { totals } : {}),
          })
          .eq('id', params.id)
          .eq('user_id', user.id)
          .select()
          .single();

        if (!error && data) {
          return NextResponse.json({ success: true, data, persistedToSupabase: true });
        }
      }
    }

    return NextResponse.json({ success: true, persistedToSupabase: false });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update food log.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createServerSupabaseClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { error } = await supabase
          .from('food_logs')
          .delete()
          .eq('id', params.id)
          .eq('user_id', user.id);

        if (!error) {
          return NextResponse.json({ success: true, deletedFromSupabase: true });
        }
      }
    }

    return NextResponse.json({ success: true, deletedFromSupabase: false });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to delete food log.' },
      { status: 500 }
    );
  }
}
