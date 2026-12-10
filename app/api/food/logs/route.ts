import { NextRequest, NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getVerifiedSession } from '@/lib/auth/session';
import {
  listServerFoodLogsForUser,
  upsertServerFoodLogForUser,
} from '@/lib/nutrition/serverFoodLogsStore';
import { FoodLogEntry } from '@/lib/types';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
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

    const session = await getVerifiedSession(req);
    if (session?.email) {
      const serverLogs = listServerFoodLogsForUser(session.email);
      return NextResponse.json({ success: true, data: serverLogs, source: 'server-session' });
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
      id,
      client_scan_key,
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
      image_thumbnail,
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

    const session = await getVerifiedSession(req);
    if (session?.email) {
      // Prevent duplicate saves for the same scan key or rapid double-click
      const existingLogs = listServerFoodLogsForUser(session.email);
      if (typeof client_scan_key === 'string' && client_scan_key.trim()) {
        const duplicateByScan = existingLogs.find(
          (l) => l.client_scan_key === client_scan_key.trim()
        );
        if (duplicateByScan) {
          return NextResponse.json({
            success: true,
            data: duplicateByScan,
            deduplicated: true,
            persistedToServer: true,
          });
        }
      }

      const entry: FoodLogEntry = {
        id:
          typeof id === 'string' && id.trim()
            ? id.trim()
            : `food-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        user_id: session.sub,
        meal_type,
        food_name,
        portion_label: portion_label || `${weight_grams || 100} g`,
        base_weight_grams: Number(base_weight_grams) || 100,
        weight_grams: Number(weight_grams) || 100,
        portion_multiplier: Number(portion_multiplier) || 1,
        totals,
        per_100g: per_100g || totals,
        item_breakdowns: Array.isArray(item_breakdowns) ? item_breakdowns : [],
        nutrition_sources: Array.isArray(nutrition_sources) ? nutrition_sources : [],
        image_thumbnail: typeof image_thumbnail === 'string' ? image_thumbnail : null,
        ...(typeof client_scan_key === 'string' && client_scan_key.trim()
          ? { client_scan_key: client_scan_key.trim() }
          : {}),
        logged_at: logged_at || new Date().toISOString(),
        created_at: new Date().toISOString(),
      };
      upsertServerFoodLogForUser(session.email, entry);
      return NextResponse.json({ success: true, data: entry, persistedToServer: true });
    }

    return NextResponse.json({ success: true, persistedToSupabase: false });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to save food log.' },
      { status: 500 }
    );
  }
}
