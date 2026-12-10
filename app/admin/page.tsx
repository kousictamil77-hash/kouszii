import React from 'react';
import { redirect } from 'next/navigation';
import { getVerifiedSession } from '@/lib/auth/session';
import { AdminDashboardClient } from '@/components/Admin/AdminDashboardClient';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const session = await getVerifiedSession();

  if (!session) {
    redirect('/admin/login');
  }

  if (session.role !== 'admin') {
    redirect('/admin/access-denied');
  }

  return <AdminDashboardClient adminEmail={session.email} adminName={session.full_name} />;
}
