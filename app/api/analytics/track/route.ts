import { NextRequest, NextResponse } from 'next/server';
import { getVerifiedSession } from '@/lib/auth/session';
import { recordAnalyticsEvent } from '@/lib/analytics/serverAnalyticsStore';
import { AnalyticsEventType } from '@/lib/types';

export const dynamic = 'force-dynamic';

const ALLOWED_CLIENT_EVENTS: AnalyticsEventType[] = ['page_view', 'workout', 'food_scan'];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const eventType = body?.event_type as AnalyticsEventType;
    const rawPath = typeof body?.path === 'string' ? body.path.slice(0, 200) : '/';

    if (!ALLOWED_CLIENT_EVENTS.includes(eventType)) {
      return NextResponse.json(
        { success: false, error: 'Unsupported analytics event type.' },
        { status: 400 }
      );
    }

    const session = await getVerifiedSession(req);
    const fallbackEmail =
      !session && typeof body?.user_email === 'string' && body.user_email.includes('@')
        ? body.user_email.toLowerCase().trim()
        : null;

    await recordAnalyticsEvent({
      event_type: eventType,
      user_email: session?.email || fallbackEmail,
      path: rawPath,
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false }, { status: 200 });
  }
}
