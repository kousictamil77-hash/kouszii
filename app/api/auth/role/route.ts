import { NextRequest, NextResponse } from 'next/server';
import { requireAuthenticatedUser } from '@/lib/auth/session';

async function rejectRoleModification(req: NextRequest) {
  const auth = await requireAuthenticatedUser(req);
  if (!auth.ok) return auth.response;

  return NextResponse.json(
    {
      success: false,
      code: 'FORBIDDEN_ROLE_ESCALATION',
      error: 'Forbidden: users cannot modify or escalate their own role.',
    },
    { status: 403 }
  );
}

export async function POST(req: NextRequest) {
  return rejectRoleModification(req);
}

export async function PATCH(req: NextRequest) {
  return rejectRoleModification(req);
}

export async function PUT(req: NextRequest) {
  return rejectRoleModification(req);
}
