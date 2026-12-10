import { NextRequest, NextResponse } from 'next/server';
import { getVerifiedSession } from '@/lib/auth/session';
import {
  addServerWaterEntry,
  deleteServerWaterEntry,
  getServerWaterState,
  updateServerWaterEntryOrGoal,
} from '@/lib/nutrition/serverWaterStore';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const session = await getVerifiedSession(req);
    if (!session?.email) {
      return NextResponse.json({
        success: true,
        dailyGoalMl: 3000,
        entries: [],
        source: 'local',
      });
    }

    const { searchParams } = new URL(req.url);
    const date = searchParams.get('date') || undefined;
    const state = getServerWaterState(session.email, date);

    return NextResponse.json({
      success: true,
      dailyGoalMl: state.dailyGoalMl,
      entries: state.entries,
      source: 'server-session',
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to fetch water logs' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, date, amount_ml, logged_at } = body || {};

    if (typeof amount_ml !== 'number' || !Number.isFinite(amount_ml) || amount_ml <= 0) {
      return NextResponse.json(
        { success: false, error: 'Valid positive water amount in ml is required.' },
        { status: 400 }
      );
    }

    const resolvedDate =
      typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
        ? date
        : new Date().toISOString().split('T')[0];

    const session = await getVerifiedSession(req);
    if (session?.email) {
      const created = addServerWaterEntry(session.email, session.sub, {
        id,
        date: resolvedDate,
        amount_ml,
        logged_at,
      });
      return NextResponse.json({ success: true, data: created, persistedToServer: true });
    }

    return NextResponse.json({ success: true, persistedToServer: false });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to add water entry.' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, amount_ml, dailyGoalMl } = body || {};
    const session = await getVerifiedSession(req);

    if (session?.email) {
      const result = updateServerWaterEntryOrGoal(session.email, {
        id,
        amount_ml,
        dailyGoalMl,
      });
      return NextResponse.json({ success: true, ...result, persistedToServer: true });
    }

    return NextResponse.json({ success: true, persistedToServer: false });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update water tracking.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'Water entry ID is required.' },
        { status: 400 }
      );
    }

    const session = await getVerifiedSession(req);
    if (session?.email) {
      const deleted = deleteServerWaterEntry(session.email, id);
      return NextResponse.json({ success: true, deleted });
    }

    return NextResponse.json({ success: true, deleted: false });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to delete water entry.' },
      { status: 500 }
    );
  }
}
