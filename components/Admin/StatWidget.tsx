import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatWidgetProps {
  title: string;
  value: string | number;
  subtitle: string;
  icon: LucideIcon;
  color: 'emerald' | 'cyan' | 'amber' | 'violet' | 'rose';
}

const colorMap = {
  emerald: 'text-[#A3E635] bg-[#A3E635]/15 border-[#A3E635]/40',
  cyan: 'text-[#06D6C7] bg-[#06D6C7]/15 border-[#06D6C7]/40',
  amber: 'text-[#FF6685] bg-[#FF6685]/15 border-[#FF6685]/40',
  violet: 'text-[#8B5CF6] bg-[#8B5CF6]/18 border-[#8B5CF6]/45',
  rose: 'text-[#FF6685] bg-[#FF6685]/15 border-[#FF6685]/40',
};

export const StatWidget = ({ title, value, subtitle, icon: Icon, color }: StatWidgetProps) => {
  return (
    <div className="p-6 rounded-3xl glass-panel glass-panel-hover border border-[#34415E] flex items-start gap-4">
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${colorMap[color]}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-[#AAB5CC] mb-1">{title}</p>
        <h3 className="text-2xl font-black text-[#F8FAFC] font-heading">{value}</h3>
        <p className="text-xs text-[#AAB5CC] mt-1">{subtitle}</p>
      </div>
    </div>
  );
};
