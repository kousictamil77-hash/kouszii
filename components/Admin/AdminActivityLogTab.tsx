'use client';

import React, { useState } from 'react';
import { AdminAuditLogEntry } from '@/lib/types';
import { ShieldCheck, Clock, CheckCircle2, XCircle, ShieldAlert } from 'lucide-react';

interface AdminActivityLogTabProps {
  logs: AdminAuditLogEntry[];
}

export function AdminActivityLogTab({ logs }: AdminActivityLogTabProps) {
  const [filter, setFilter] = useState<'all' | 'success' | 'failed' | 'blocked'>('all');

  const filtered = filter === 'all' ? logs : logs.filter((l) => l.status === filter);

  return (
    <div className="rounded-3xl glass-panel border border-[#34415E] p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[#F8FAFC] font-heading flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#06D6C7]" />
            Admin Activity &amp; Security Log
          </h2>
          <p className="text-xs text-[#AAB5CC]">
            Audit trail of administrator logins, logouts, user moderation, exercise updates, and settings changes.
          </p>
        </div>

        <div className="inline-flex gap-1 bg-[#101629] p-1 rounded-xl border border-[#34415E] self-start sm:self-auto">
          {(['all', 'success', 'failed', 'blocked'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={`px-3 py-1 rounded-lg text-[11px] font-bold capitalize ${
                filter === s
                  ? 'bg-[#06D6C7] text-[#101629]'
                  : 'text-[#AAB5CC] hover:text-[#F8FAFC]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-10 text-center text-xs text-[#AAB5CC]">
          No administrative events recorded under this filter yet.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#34415E] text-[#AAB5CC] uppercase text-[10px] tracking-wider bg-[#151F35]/80">
              <tr>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Administrator</th>
                <th className="px-4 py-3">Target / Details</th>
                <th className="px-4 py-3">Date &amp; Time</th>
                <th className="px-4 py-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#34415E]/50 text-[#F8FAFC]">
              {filtered.map((entry) => (
                <tr key={entry.id} className="hover:bg-[#151F35]/60">
                  <td className="px-4 py-3 font-bold">{entry.action}</td>
                  <td className="px-4 py-3 text-[#06D6C7]">{entry.admin_email}</td>
                  <td className="px-4 py-3 text-[#AAB5CC] max-w-xs truncate">
                    {[entry.target, entry.details].filter(Boolean).join(' • ') || '—'}
                  </td>
                  <td className="px-4 py-3 text-[#AAB5CC] whitespace-nowrap">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(entry.created_at).toLocaleString()}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        entry.status === 'success'
                          ? 'bg-[#A3E635]/15 text-[#A3E635] border border-[#A3E635]/40'
                          : entry.status === 'blocked'
                          ? 'bg-amber-500/15 text-amber-300 border border-amber-500/40'
                          : 'bg-[#FF6685]/15 text-[#FF6685] border border-[#FF6685]/40'
                      }`}
                    >
                      {entry.status === 'success' ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : entry.status === 'blocked' ? (
                        <ShieldAlert className="w-3 h-3" />
                      ) : (
                        <XCircle className="w-3 h-3" />
                      )}
                      {entry.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
