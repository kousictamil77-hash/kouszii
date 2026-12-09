import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: string;
  trendPositive?: boolean;
  color?: 'emerald' | 'cyan' | 'amber' | 'rose' | 'violet' | 'purple' | 'lime' | 'coral';
  progress?: number;
}

export function StatsCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  trendPositive = true,
  color = 'cyan',
  progress,
}: StatsCardProps) {
  const colorMap = {
    cyan: {
      gradient: 'from-[#06D6C7]/14 via-[#202D49] to-[#151F35]',
      border: 'border-[#34415E] hover:border-[#06D6C7]/65',
      iconBg: 'bg-[#06D6C7]/18 text-[#06D6C7] border-[#06D6C7]/40',
      glow: 'hover:shadow-[0_14px_34px_-10px_rgba(6,214,199,0.4)]',
      bar: 'from-[#06D6C7] to-[#3B82F6]',
      trendText: 'text-[#06D6C7]',
    },
    purple: {
      gradient: 'from-[#8B5CF6]/16 via-[#202D49] to-[#151F35]',
      border: 'border-[#34415E] hover:border-[#8B5CF6]/65',
      iconBg: 'bg-[#8B5CF6]/20 text-[#8B5CF6] border-[#8B5CF6]/45',
      glow: 'hover:shadow-[0_14px_34px_-10px_rgba(139,92,246,0.42)]',
      bar: 'from-[#8B5CF6] to-[#06D6C7]',
      trendText: 'text-[#8B5CF6]',
    },
    lime: {
      gradient: 'from-[#A3E635]/14 via-[#202D49] to-[#151F35]',
      border: 'border-[#34415E] hover:border-[#A3E635]/65',
      iconBg: 'bg-[#A3E635]/18 text-[#A3E635] border-[#A3E635]/40',
      glow: 'hover:shadow-[0_14px_34px_-10px_rgba(163,230,53,0.38)]',
      bar: 'from-[#A3E635] to-[#06D6C7]',
      trendText: 'text-[#A3E635]',
    },
    coral: {
      gradient: 'from-[#FF6685]/14 via-[#202D49] to-[#151F35]',
      border: 'border-[#34415E] hover:border-[#FF6685]/65',
      iconBg: 'bg-[#FF6685]/18 text-[#FF6685] border-[#FF6685]/40',
      glow: 'hover:shadow-[0_14px_34px_-10px_rgba(255,102,133,0.4)]',
      bar: 'from-[#FF6685] to-[#8B5CF6]',
      trendText: 'text-[#FF6685]',
    },
    emerald: {
      gradient: 'from-[#06D6C7]/14 via-[#202D49] to-[#151F35]',
      border: 'border-[#34415E] hover:border-[#06D6C7]/65',
      iconBg: 'bg-[#06D6C7]/18 text-[#06D6C7] border-[#06D6C7]/40',
      glow: 'hover:shadow-[0_14px_34px_-10px_rgba(6,214,199,0.4)]',
      bar: 'from-[#06D6C7] to-[#A3E635]',
      trendText: 'text-[#A3E635]',
    },
    amber: {
      gradient: 'from-[#FF6685]/14 via-[#202D49] to-[#151F35]',
      border: 'border-[#34415E] hover:border-[#FF6685]/65',
      iconBg: 'bg-[#FF6685]/18 text-[#FF6685] border-[#FF6685]/40',
      glow: 'hover:shadow-[0_14px_34px_-10px_rgba(255,102,133,0.4)]',
      bar: 'from-[#FF6685] to-[#8B5CF6]',
      trendText: 'text-[#FF6685]',
    },
    rose: {
      gradient: 'from-[#FF6685]/14 via-[#202D49] to-[#151F35]',
      border: 'border-[#34415E] hover:border-[#FF6685]/65',
      iconBg: 'bg-[#FF6685]/18 text-[#FF6685] border-[#FF6685]/40',
      glow: 'hover:shadow-[0_14px_34px_-10px_rgba(255,102,133,0.4)]',
      bar: 'from-[#FF6685] to-[#8B5CF6]',
      trendText: 'text-[#FF6685]',
    },
    violet: {
      gradient: 'from-[#8B5CF6]/16 via-[#202D49] to-[#151F35]',
      border: 'border-[#34415E] hover:border-[#8B5CF6]/65',
      iconBg: 'bg-[#8B5CF6]/20 text-[#8B5CF6] border-[#8B5CF6]/45',
      glow: 'hover:shadow-[0_14px_34px_-10px_rgba(139,92,246,0.42)]',
      bar: 'from-[#8B5CF6] to-[#06D6C7]',
      trendText: 'text-[#8B5CF6]',
    },
  };

  const scheme = colorMap[color] || colorMap.cyan;

  return (
    <div
      className={`relative overflow-hidden rounded-3xl bg-gradient-to-br ${scheme.gradient} p-5 sm:p-6 border ${scheme.border} ${scheme.glow} shadow-glass transition-all duration-300 hover:-translate-y-1`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="text-[11px] font-bold text-[#AAB5CC] uppercase tracking-wider">
            {title}
          </span>
          <div className="text-3xl sm:text-4xl font-black text-[#F8FAFC] mt-1.5 font-heading tracking-tight">
            {value}
          </div>
        </div>

        <div
          className={`w-12 h-12 rounded-2xl flex items-center justify-center border shrink-0 ${scheme.iconBg}`}
        >
          <Icon className="w-5 h-5" />
        </div>
      </div>

      {progress !== undefined && (
        <div className="mt-4">
          <div className="w-full h-2 rounded-full bg-[#101629]/90 overflow-hidden border border-[#34415E]/60">
            <div
              className={`h-full rounded-full bg-gradient-to-r ${scheme.bar} transition-all duration-700`}
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        </div>
      )}

      {(subtitle || trend) && (
        <div className="mt-4 pt-3 border-t border-[#34415E]/60 flex items-center justify-between gap-2 text-xs">
          {subtitle && <span className="text-[#AAB5CC] truncate">{subtitle}</span>}
          {trend && (
            <span
              className={`font-bold shrink-0 ${
                trendPositive ? scheme.trendText : 'text-[#FF6685]'
              }`}
            >
              {trend}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
