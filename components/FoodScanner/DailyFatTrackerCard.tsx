'use client';

import React, { useState, useEffect } from 'react';
import { Droplets, Edit3, Check } from 'lucide-react';

interface DailyFatTrackerCardProps {
  fatGoalG: number;
  fatConsumedG: number;
  onSaveFatGoal: (grams: number) => void;
}

export function DailyFatTrackerCard({
  fatGoalG,
  fatConsumedG,
  onSaveFatGoal,
}: DailyFatTrackerCardProps) {
  const [editing, setEditing] = useState(false);
  const [inputVal, setInputVal] = useState<number>(fatGoalG);

  useEffect(() => {
    setInputVal(fatGoalG);
  }, [fatGoalG]);

  const remaining = Math.max(0, Math.round((fatGoalG - fatConsumedG) * 10) / 10);
  const pct = Math.min(100, Math.round((fatConsumedG / Math.max(1, fatGoalG)) * 100));

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (Number.isFinite(inputVal) && inputVal >= 20 && inputVal <= 250) {
      onSaveFatGoal(Math.round(inputVal));
    }
    setEditing(false);
  };

  return (
    <section
      id="daily-fat-tracker"
      className="rounded-3xl glass-panel border border-[#34415E] hover:border-[#FF6685]/45 transition-colors p-6 sm:p-7 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF6685]">
            Section 4 • Daily Fat Tracker
          </span>
          <h2 className="text-xl font-extrabold text-[#F8FAFC] font-heading flex items-center gap-2">
            <Droplets className="w-5 h-5 text-[#FF6685]" />
            Daily Fat Tracker
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className="px-3.5 py-1.5 rounded-xl bg-[#151F35] hover:bg-[#202D49] border border-[#34415E] text-xs font-bold text-[#FF6685] inline-flex items-center gap-1.5"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>{editing ? 'Cancel' : 'Edit Goal'}</span>
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="p-4 rounded-2xl bg-[#101629]/90 border border-[#FF6685]/40 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-[#AAB5CC]">Daily Fat Goal:</label>
            <input
              type="number"
              min={20}
              max={250}
              value={inputVal}
              onChange={(e) => setInputVal(Number(e.target.value))}
              className="w-24 px-3 py-1.5 rounded-xl bg-[#151F35] border border-[#FF6685] text-sm font-bold text-[#F8FAFC]"
            />
            <span className="text-xs text-[#AAB5CC]">g</span>
          </div>
          <button
            type="submit"
            className="btn-neon-primary px-4 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1"
          >
            <Check className="w-3.5 h-3.5" />
            Save
          </button>
        </form>
      )}

      <div className="grid grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-[#101629]/85 border border-[#34415E]">
          <span className="block text-[11px] font-semibold text-[#AAB5CC]">Daily Fat Goal</span>
          <strong className="block text-xl sm:text-2xl font-black text-[#F8FAFC] font-heading mt-1">
            {fatGoalG} g
          </strong>
        </div>

        <div className="p-4 rounded-2xl bg-[#101629]/85 border border-[#FF6685]/40">
          <span className="block text-[11px] font-semibold text-[#FF6685]">Fat Consumed</span>
          <strong className="block text-xl sm:text-2xl font-black text-[#FF6685] font-heading mt-1">
            {fatConsumedG.toFixed(1)} g
          </strong>
        </div>

        <div className="p-4 rounded-2xl bg-[#101629]/85 border border-[#34415E]">
          <span className="block text-[11px] font-semibold text-[#A3E635]">Fat Remaining</span>
          <strong className="block text-xl sm:text-2xl font-black text-[#A3E635] font-heading mt-1">
            {remaining.toFixed(1)} g
          </strong>
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-[#AAB5CC]">
          <span>Daily Fat Progress</span>
          <span className="font-bold text-[#F8FAFC]">{pct}%</span>
        </div>
        <div className="w-full h-3 rounded-full bg-[#101629] overflow-hidden border border-[#34415E]/60">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#FF6685] to-[#8B5CF6] transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </section>
  );
}
