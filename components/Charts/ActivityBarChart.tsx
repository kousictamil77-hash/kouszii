'use client';

import React, { useState } from 'react';
import { DailyActivityStat } from '@/lib/types';
import { Flame, BarChart2 } from 'lucide-react';

interface ActivityBarChartProps {
  data7Days: DailyActivityStat[];
  data4Weeks: DailyActivityStat[];
  data12Months: DailyActivityStat[];
}

export function ActivityBarChart({ data7Days, data4Weeks, data12Months }: ActivityBarChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [timeframe, setTimeframe] = useState<'7d' | '4w' | '12m'>('7d');

  const activeData = timeframe === '7d' ? data7Days : timeframe === '4w' ? data4Weeks : data12Months;

  if (!activeData || activeData.length === 0) {
    return (
      <div className="p-8 text-center text-[#AAB5CC] text-xs">
        No workout activity logged for this timeframe.
      </div>
    );
  }

  const maxMinutes = Math.max(...activeData.map((d) => d.minutes), 45);

  // Compute smooth SVG trend line coordinates across bars
  const linePoints = activeData.map((item, idx) => {
    const x =
      activeData.length > 1 ? (idx / (activeData.length - 1)) * 100 : 50;
    const pct = item.minutes === 0 ? 4 : Math.max(10, Math.min(96, (item.minutes / maxMinutes) * 90));
    const y = 100 - pct;
    return { x, y };
  });

  const linePath = linePoints
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(2)} ${pt.y.toFixed(2)}`)
    .join(' ');

  return (
    <div className="space-y-4">
      {/* Chart Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <span className="text-xs font-bold text-[#F8FAFC] uppercase tracking-wider flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-[#06D6C7]/15 border border-[#06D6C7]/40 text-[#06D6C7] flex items-center justify-center">
            <BarChart2 className="w-4 h-4" />
          </span>
          Activity Trends
        </span>

        <div className="flex items-center gap-1 bg-[#101629]/80 p-1 rounded-xl border border-[#34415E]">
          {(
            [
              { id: '7d', label: 'Daily' },
              { id: '4w', label: 'Weekly' },
              { id: '12m', label: 'Monthly' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setTimeframe(tab.id);
                setHoveredIdx(null);
              }}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-all ${
                timeframe === tab.id
                  ? 'bg-gradient-to-r from-[#06D6C7]/25 to-[#8B5CF6]/25 text-[#F8FAFC] border border-[#06D6C7]/40'
                  : 'text-[#AAB5CC] hover:text-[#F8FAFC]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Tooltip Bar */}
      <div className="h-7 flex items-center">
        {hoveredIdx !== null ? (
          <div className="text-xs flex items-center gap-2.5 animate-fadeIn bg-[#101629]/90 px-3 py-1 rounded-xl border border-[#06D6C7]/40 shadow-glow-cyan">
            <span className="text-[#F8FAFC] font-extrabold">{activeData[hoveredIdx].day_label}:</span>
            <span className="text-[#06D6C7] font-bold">{activeData[hoveredIdx].minutes} mins</span>
            <span className="text-[#A3E635] font-semibold">
              ({activeData[hoveredIdx].calories} kcal)
            </span>
          </div>
        ) : (
          <div className="text-xs text-[#AAB5CC] flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-[#FF6685]" />
            Hover or tap bars to inspect workout duration and calories
          </div>
        )}
      </div>

      {/* Gradient Bar Chart + Smooth Line Overlay */}
      <div className="relative h-48 sm:h-56 w-full flex items-end justify-between gap-2 pt-8 pb-3 px-3 rounded-2xl bg-[#101629]/75 border border-[#34415E]/80 overflow-x-auto">
        {/* Smooth Trend Line SVG */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-4 top-8 bottom-9 w-[calc(100%-2rem)] h-[calc(100%-4.25rem)] opacity-75"
        >
          <defs>
            <linearGradient id="neonTrendStroke" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#06D6C7" />
              <stop offset="50%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#8B5CF6" />
            </linearGradient>
          </defs>
          <path
            d={linePath}
            fill="none"
            stroke="url(#neonTrendStroke)"
            strokeWidth="2.2"
            vectorEffect="non-scaling-stroke"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {activeData.map((item, idx) => {
          const heightPct = Math.max(8, Math.min(100, Math.round((item.minutes / maxMinutes) * 100)));
          const isHovered = hoveredIdx === idx;
          const isCurrent = idx === activeData.length - 1;

          return (
            <div
              key={idx}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={() => setHoveredIdx(idx)}
              className="relative z-10 flex-1 min-w-[26px] flex flex-col items-center h-full justify-end group cursor-pointer"
            >
              <div
                className={`text-[10px] font-bold transition-all mb-1.5 ${
                  isHovered || isCurrent
                    ? 'text-[#06D6C7] scale-110'
                    : 'text-[#AAB5CC] opacity-0 group-hover:opacity-100'
                }`}
              >
                {item.minutes > 0 ? `${item.minutes}m` : ''}
              </div>

              <div className="w-full max-w-[38px] h-full flex items-end bg-[#151F35]/90 rounded-xl overflow-hidden p-0.5 border border-[#34415E]/50">
                <div
                  style={{ height: `${item.minutes === 0 ? 0 : heightPct}%` }}
                  className={`w-full rounded-lg transition-all duration-500 ${
                    item.minutes === 0
                      ? 'bg-transparent'
                      : isCurrent
                      ? 'bg-gradient-to-t from-[#8B5CF6] via-[#3B82F6] to-[#06D6C7] shadow-glow-cyan'
                      : isHovered
                      ? 'bg-gradient-to-t from-[#8B5CF6] to-[#06D6C7]'
                      : 'bg-gradient-to-t from-[#34415E] to-[#3B82F6]/65 group-hover:from-[#8B5CF6]/80 group-hover:to-[#06D6C7]/85'
                  }`}
                />
              </div>

              <span
                className={`text-[9px] sm:text-[11px] font-semibold mt-2 whitespace-nowrap transition-colors ${
                  isCurrent
                    ? 'text-[#06D6C7] font-bold'
                    : isHovered
                    ? 'text-[#F8FAFC]'
                    : 'text-[#AAB5CC]'
                }`}
              >
                {item.day_label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
