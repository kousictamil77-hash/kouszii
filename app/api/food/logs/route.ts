import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export async function GET() {
  try {
    const supabase = createServerSupabaseClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data, error } = await supabase
          .from('food_logs')
          .select('*')
          .eq('user_id', user.id)
          .order('logged_at', { ascending: false });

        if (!error && data) {
          return NextResponse.json({ success: true, data, source: 'supabase' });
        }
      }
    }

    return NextResponse.json({ success: true, data: [], source: 'local' });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to fetch food logs', data: [] },
      { status: 200 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      meal_type,
      food_name,
      portion_label,
      base_weight_grams,
      weight_grams,
      portion_multiplier,
      totals,
      per_100g,
      item_breakdowns,
      nutrition_sources,
      logged_at,
    } = body || {};

    if (!food_name || !meal_type || !totals) {
      return NextResponse.json(
        { success: false, error: 'Missing required food log fields.' },
        { status: 400 }
      );
    }

    const supabase = createServerSupabaseClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data, error } = await supabase
          .from('food_logs')
          .insert({
            user_id: user.id,
            meal_type,
            food_name,
            portion_label: portion_label || `${weight_grams || 100} g`,
            base_weight_grams: Number(base_weight_grams) || 100,
            weight_grams: Number(weight_grams) || 100,
            portion_multiplier: Number(portion_multiplier) || 1,
            totals,
            per_100g: per_100g || null,
            item_breakdowns: item_breakdowns || [],
            nutrition_sources: nutrition_sources || [],
            logged_at: logged_at || new Date().toISOString(),
          })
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
      { success: false, error: error?.message || 'Failed to save food log.' },
      { status: 500 }
    );
  }
}
