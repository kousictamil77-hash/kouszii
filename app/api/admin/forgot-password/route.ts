import { NextRequest, NextResponse } from 'next/server';
import { getConfiguredAdminEnv } from '@/lib/auth/serverAuthStore';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const cleanEmail = typeof body?.email === 'string' ? body.email.toLowerCase().trim() : '';

    if (!cleanEmail || !cleanEmail.includes('@')) {
      return NextResponse.json(
        { success: false, error: 'Please provide a valid administrator email address.' },
        { status: 400 }
      );
    }

    const { email: configuredAdminEmail } = getConfiguredAdminEnv();
    const supabase = createServerSupabaseClient();

    // If Supabase is configured and matches the admin account, trigger a standard reset email without leaking credentials
    if (supabase && configuredAdminEmail && cleanEmail === configuredAdminEmail) {
      try {
        const origin = req.nextUrl.origin;
        await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${origin}/admin/login`,
        });
      } catch {
        // Silently avoid exposing internal provider state
      }
    }

    return NextResponse.json({
      success: true,
      message:
        'If this matches the configured administrator email, follow your Supabase recovery email or update ADMIN_PASSWORD / ADMIN_PASSWORD_HASH in server environment variables and redeploy.',
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Unable to process recovery request.' },
      { status: 500 }
    );
  }
}
