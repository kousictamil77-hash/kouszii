import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth/session';
import { adminDeleteUserAccount, adminUpdateUserAccount } from '@/lib/auth/serverAuthStore';

export const dynamic = 'force-dynamic';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> | { id: string } }
) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const resolvedParams = await Promise.resolve(context.params);
    const id = resolvedParams.id;
    const body = await req.json();

    if (body && typeof body === 'object' && 'role' in body) {
      return NextResponse.json(
        {
          success: false,
          error: 'Role escalation or role modification via this endpoint is strictly forbidden.',
        },
        { status: 403 }
      );
    }

    const updated = await adminUpdateUserAccount(id, {
      active: typeof body?.active === 'boolean' ? body.active : undefined,
      full_name: typeof body?.full_name === 'string' ? body.full_name : undefined,
    });

    if (!updated) {
      return NextResponse.json(
        { success: false, error: 'User not found or protected administrator account.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, user: updated });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to update user.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> | { id: string } }
) {
  const auth = await requireAdmin(req);
  if (!auth.ok) return auth.response;

  try {
    const resolvedParams = await Promise.resolve(context.params);
    const id = resolvedParams.id;

    const deleted = await adminDeleteUserAccount(id);
    if (!deleted) {
      return NextResponse.json(
        { success: false, error: 'User not found or cannot delete administrator account.' },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error?.message || 'Failed to delete user.' },
      { status: 500 }
    );
  }
}
