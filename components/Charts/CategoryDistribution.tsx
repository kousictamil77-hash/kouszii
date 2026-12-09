'use client';

import React from 'react';
import { CategoryBreakdownStat } from '@/lib/types';
import { PieChart } from 'lucide-react';

interface CategoryDistributionProps {
  data: CategoryBreakdownStat[];
}

const NEON_CATEGORY_COLORS = [
  { dot: '#06D6C7', gradient: 'from-[#06D6C7] to-[#3B82F6]' },
  { dot: '#8B5CF6', gradient: 'from-[#8B5CF6] to-[#06D6C7]' },
  { dot: '#A3E635', gradient: 'from-[#A3E635] to-[#06D6C7]' },
  { dot: '#FF6685', gradient: 'from-[#FF6685] to-[#8B5CF6]' },
];

export function CategoryDistribution({ data }: CategoryDistributionProps) {
  if (!data || data.length === 0) {
    return (
      <div className="p-8 text-center text-[#AAB5CC] text-xs">
        No category distribution data available yet.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#F8FAFC] uppercase tracking-wider flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-[#8B5CF6]/20 border border-[#8B5CF6]/45 text-[#8B5CF6] flex items-center justify-center">
            <PieChart className="w-4 h-4" />
          </span>
          Workout Target Distribution
        </span>
      </div>

      <div className="space-y-4">
        {data.map((cat, idx) => {
          const theme = NEON_CATEGORY_COLORS[idx % NEON_CATEGORY_COLORS.length];
          return (
            <div key={idx} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div
                    className="w-2.5 h-2.5 rounded-full shadow-sm"
                    style={{ backgroundColor: theme.dot }}
                  />
                  <span className="font-semibold text-[#F8FAFC]">{cat.category_name}</span>
                </div>
                <div className="flex items-center gap-2 text-[#AAB5CC]">
                  <span>{cat.count} workouts</span>
                  <span className="font-extrabold text-[#F8FAFC]">({cat.percentage}%)</span>
                </div>
              </div>

              <div className="w-full h-2.5 rounded-full bg-[#101629]/85 overflow-hidden border border-[#34415E]/60">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${theme.gradient} transition-all duration-700`}
                  style={{ width: `${Math.max(4, cat.percentage)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
