'use client';

import React from 'react';
import { AnalyticsRange } from '@/lib/types';
import {
  UserPlus,
  LogIn,
  Globe,
  BarChart3,
  Dumbbell,
  ScanLine,
} from 'lucide-react';

export interface AdminChartPoint {
  label: string;
  key: string;
  registrations: number;
  logins: number;
  visits: number;
  workouts: number;
  foodScans: number;
}

export interface MonthlyTrafficPoint {
  label: string;
  key: string;
  visits: number;
  logins: number;
}

interface AdminAnalyticsChartsProps {
  range: AnalyticsRange;
  onChangeRange: (r: AnalyticsRange) => void;
  series: AdminChartPoint[];
  monthlyTraffic: MonthlyTrafficPoint[];
}

const RANGE_OPTIONS: { key: AnalyticsRange; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: '7d', label: 'Last 7 days' },
  { key: '30d', label: 'Last 30 days' },
  { key: '12m', label: 'Last 12 months' },
];

function MiniBarChart({
  title,
  subtitle,
  icon: Icon,
  accentGradient,
  accentText,
  points,
}: {
  title: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
  accentGradient: string;
  accentText: string;
  points: { label: string; value: number }[];
}) {
  const maxVal = Math.max(1, ...points.map((p) => p.value));
  const totalVal = points.reduce((acc, p) => acc + p.value, 0);

  return (
    <div className="rounded-3xl glass-panel border border-[#34415E] p-5 sm:p-6 space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-sm sm:text-base font-extrabold text-[#F8FAFC] font-heading flex items-center gap-2">
            <Icon className={`w-4 h-4 ${accentText}`} />
            <span>{title}</span>
          </h3>
          <p className="text-[11px] text-[#AAB5CC]">{subtitle}</p>
        </div>
        <span className={`px-2.5 py-0.5 rounded-full bg-[#101629] border border-[#34415E] text-xs font-extrabold ${accentText}`}>
          {totalVal}
        </span>
      </div>

      <div className="overflow-x-auto pb-1">
        <div
          className="h-40 flex items-end gap-1.5 border-b border-[#34415E]/80 pb-2"
          style={{ minWidth: points.length > 14 ? `${points.length * 24}px` : undefined }}
        >
          {points.map((pt, idx) => {
            const pct = pt.value > 0 ? Math.max(10, Math.round((pt.value / maxVal) * 100)) : 4;
            return (
              <div
                key={`${pt.label}-${idx}`}
                className="flex-1 flex flex-col items-center justify-end gap-1 h-full min-w-[16px]"
                title={`${pt.label}: ${pt.value}`}
              >
                <span className="text-[9px] font-bold text-[#AAB5CC]">
                  {pt.value > 0 ? pt.value : ''}
                </span>
                <div className="w-full max-w-[28px] h-28 bg-[#101629] rounded-t-lg flex items-end overflow-hidden border border-[#34415E]/50">
                  <div
                    className={`w-full rounded-t-lg transition-all duration-500 ${
                      pt.value > 0 ? `bg-gradient-to-t ${accentGradient}` : 'bg-transparent'
                    }`}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span className="text-[9px] text-[#AAB5CC] truncate max-w-full">
                  {pt.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function AdminAnalyticsCharts({
  range,
  onChangeRange,
  series,
  monthlyTraffic,
}: AdminAnalyticsChartsProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[#F8FAFC] font-heading">
            Live Platform Analytics
          </h2>
          <p className="text-xs text-[#AAB5CC]">
            Real-time event telemetry across registrations, logins, page views, workouts, and AI food scans.
          </p>
        </div>

        <div className="inline-flex flex-wrap gap-1 bg-[#101629] p-1 rounded-2xl border border-[#34415E] self-start sm:self-auto">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => onChangeRange(opt.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                range === opt.key
                  ? 'bg-gradient-to-r from-[#06D6C7] to-[#8B5CF6] text-white'
                  : 'text-[#AAB5CC] hover:text-[#F8FAFC]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* 6 Interactive Analytics Graphs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <MiniBarChart
          title="Daily User Registrations"
          subtitle="New accounts created in selected timeframe"
          icon={UserPlus}
          accentGradient="from-[#06D6C7] to-[#A3E635]"
          accentText="text-[#A3E635]"
          points={series.map((p) => ({ label: p.label, value: p.registrations }))}
        />

        <MiniBarChart
          title="Login Activity"
          subtitle="Successful user & administrator logins"
          icon={LogIn}
          accentGradient="from-[#8B5CF6] to-[#06D6C7]"
          accentText="text-[#06D6C7]"
          points={series.map((p) => ({ label: p.label, value: p.logins }))}
        />

        <MiniBarChart
          title="Website Traffic (Page Views)"
          subtitle="Recorded page visits in selected timeframe"
          icon={Globe}
          accentGradient="from-[#3B82F6] to-[#06D6C7]"
          accentText="text-[#06D6C7]"
          points={series.map((p) => ({ label: p.label, value: p.visits }))}
        />

        <MiniBarChart
          title="Monthly Website Traffic"
          subtitle="Total recorded visits over the last 6 months"
          icon={BarChart3}
          accentGradient="from-[#8B5CF6] to-[#FF6685]"
          accentText="text-[#8B5CF6]"
          points={monthlyTraffic.map((p) => ({ label: p.label, value: p.visits }))}
        />

        <MiniBarChart
          title="Workout Activity"
          subtitle="Completed workout sessions logged"
          icon={Dumbbell}
          accentGradient="from-[#A3E635] to-[#06D6C7]"
          accentText="text-[#A3E635]"
          points={series.map((p) => ({ label: p.label, value: p.workouts }))}
        />

        <MiniBarChart
          title="AI Food Scanner Usage"
          subtitle="Meal scans & nutrition lookups performed"
          icon={ScanLine}
          accentGradient="from-[#FF6685] to-[#8B5CF6]"
          accentText="text-[#FF6685]"
          points={series.map((p) => ({ label: p.label, value: p.foodScans }))}
        />
      </div>
    </div>
  );
}
