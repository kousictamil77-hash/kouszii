import React from 'react';
import Link from 'next/link';
import { ShieldAlert, ArrowLeft, Lock } from 'lucide-react';

export const metadata = {
  title: 'Access Denied | FitPlanner',
};

export default function AdminAccessDeniedPage() {
  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-16">
      <div className="max-w-md w-full glass-panel rounded-3xl p-8 border border-[#FF6685]/40 text-center space-y-5 shadow-[0_0_40px_rgba(255,102,133,0.12)]">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-[#FF6685]/15 border border-[#FF6685]/40 flex items-center justify-center text-[#FF6685]">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-extrabold uppercase tracking-widest text-[#FF6685]">
            403 • Access Denied
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] font-heading">
            Administrator Only Area
          </h1>
          <p className="text-sm text-[#AAB5CC]">
            Your current account has standard user permissions and is not authorized to view the
            FitPlanner Admin Dashboard.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Link
            href="/dashboard"
            className="btn-neon-primary flex-1 py-3 px-4 rounded-xl font-bold text-xs inline-flex items-center justify-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Go to My Dashboard</span>
          </Link>
          <Link
            href="/admin/login"
            className="flex-1 py-3 px-4 rounded-xl bg-[#151F35] border border-[#34415E] hover:border-[#06D6C7]/50 text-[#F8FAFC] font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Lock className="w-3.5 h-3.5 text-[#06D6C7]" />
            <span>Admin Sign In</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
