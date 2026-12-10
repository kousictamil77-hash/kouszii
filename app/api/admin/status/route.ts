import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/session';
import { getConfiguredAdminEnv, getSupabaseServiceClient } from '@/lib/auth/serverAuthStore';
import { getVisionConfigurationStatus } from '@/lib/nutrition/vision';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  const vision = getVisionConfigurationStatus();
  const supa = getSupabaseServiceClient();
  const adminEnv = getConfiguredAdminEnv();
  const explicitSessionSecret = Boolean(
    process.env.AUTH_SESSION_SECRET?.trim() &&
      !process.env.AUTH_SESSION_SECRET.includes('replace-with')
  );

  // Strictly expose boolean health status — never expose secrets or keys
  return NextResponse.json(
    {
      success: true,
      status: {
        environment: process.env.NODE_ENV || 'development',
        supabaseConfigured: Boolean(supa),
        geminiVisionConfigured: vision.aiVisionConfigured && vision.provider === 'gemini',
        openAiVisionConfigured: vision.aiVisionConfigured && vision.provider === 'openai',
        usdaCustomKeyConfigured: vision.usdaConfigured,
        adminEnvConfigured: Boolean(adminEnv.email && adminEnv.passwordHash),
        sessionSecretConfigured: explicitSessionSecret,
      },
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
