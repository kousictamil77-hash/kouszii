'use client';

import React, { useState, useEffect } from 'react';
import { Dumbbell, Edit3, Check, RotateCcw } from 'lucide-react';
import { UserProfile } from '@/lib/types';
import { FITNESS_GOAL_META, inferFitnessGoal } from '@/lib/nutrition/requirements';

interface DailyProteinGoalCardProps {
  profile: UserProfile;
  proteinGoalG: number;
  proteinConsumedG: number;
  suggestedProteinG: number;
  onSaveProteinGoal: (grams: number) => void;
  onResetProteinGoalToSuggested: () => void;
}

export function DailyProteinGoalCard({
  profile,
  proteinGoalG,
  proteinConsumedG,
  suggestedProteinG,
  onSaveProteinGoal,
  onResetProteinGoalToSuggested,
}: DailyProteinGoalCardProps) {
  const [editing, setEditing] = useState(false);
  const [inputVal, setInputVal] = useState<number>(proteinGoalG);

  useEffect(() => {
    setInputVal(proteinGoalG);
  }, [proteinGoalG]);

  const remaining = Math.max(0, Math.round((proteinGoalG - proteinConsumedG) * 10) / 10);
  const rawPct = Math.round((proteinConsumedG / Math.max(1, proteinGoalG)) * 100);
  const ringPct = Math.min(100, rawPct);

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (ringPct / 100) * circumference;

  const goalMeta = FITNESS_GOAL_META[inferFitnessGoal(profile)];
  const weightKg = profile.weight_kg || 70;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (Number.isFinite(inputVal) && inputVal >= 20 && inputVal <= 400) {
      onSaveProteinGoal(Math.round(inputVal));
    }
    setEditing(false);
  };

  return (
    <section
      id="daily-protein-goal"
      className="rounded-3xl bg-gradient-to-br from-[#06D6C7]/16 via-[#202D49] to-[#151F35] border border-[#06D6C7]/45 p-6 sm:p-7 shadow-glass space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#06D6C7]">
            Section 3 • Daily Nutrition Goals
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#F8FAFC] font-heading flex items-center gap-2">
            <Dumbbell className="w-5 h-5 text-[#06D6C7]" />
            YOUR DAILY PROTEIN GOAL
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className="px-3.5 py-1.5 rounded-xl bg-[#101629]/85 hover:bg-[#151F35] border border-[#34415E] hover:border-[#06D6C7]/60 text-xs font-bold text-[#06D6C7] inline-flex items-center gap-1.5"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>{editing ? 'Cancel' : 'Edit Goal'}</span>
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="p-4 rounded-2xl bg-[#101629]/90 border border-[#06D6C7]/40 flex flex-wrap items-center justify-between gap-3 animate-fadeInUp"
        >
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-[#AAB5CC]">Custom Daily Goal:</label>
            <input
              type="number"
              min={20}
              max={400}
              value={inputVal}
              onChange={(e) => setInputVal(Number(e.target.value))}
              className="w-24 px-3 py-1.5 rounded-xl bg-[#151F35] border border-[#06D6C7] text-sm font-bold text-[#F8FAFC] focus:outline-none"
            />
            <span className="text-xs text-[#AAB5CC]">g</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onResetProteinGoalToSuggested();
                setEditing(false);
              }}
              className="px-3 py-1.5 rounded-xl bg-[#151F35] border border-[#34415E] text-[11px] font-semibold text-[#AAB5CC] hover:text-[#F8FAFC] inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              Use Suggested ({suggestedProteinG} g)
            </button>
            <button
              type="submit"
              className="btn-neon-primary px-4 py-1.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" />
              Save Goal
            </button>
          </div>
        </form>
      )}

      {/* Circular Progress Ring + 3 Clear KPI Numbers */}
      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
          <svg className="w-36 h-36 -rotate-90" viewBox="0 0 132 132">
            <circle
              cx="66"
              cy="66"
              r={radius}
              stroke="rgba(16,22,41,0.9)"
              strokeWidth="11"
              fill="none"
            />
            <circle
              cx="66"
              cy="66"
              r={radius}
              stroke="url(#fpProteinGrad)"
              strokeWidth="11"
              strokeLinecap="round"
              fill="none"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-all duration-700"
            />
            <defs>
              <linearGradient id="fpProteinGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#06D6C7" />
                <stop offset="100%" stopColor="#8B5CF6" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute text-center">
            <span className="block text-2xl font-black text-[#F8FAFC] font-heading">{rawPct}%</span>
            <span className="block text-[10px] font-semibold text-[#06D6C7] uppercase tracking-wider">
              Daily Goal
            </span>
          </div>
        </div>

        <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-2xl bg-[#101629]/85 border border-[#34415E]">
            <span className="block text-[11px] font-semibold text-[#AAB5CC]">Daily Protein Goal</span>
            <strong className="block text-2xl font-black text-[#F8FAFC] font-heading mt-1">
              {proteinGoalG} g
            </strong>
          </div>

          <div className="p-4 rounded-2xl bg-[#101629]/85 border border-[#06D6C7]/40">
            <span className="block text-[11px] font-semibold text-[#06D6C7]">Protein Consumed</span>
            <strong className="block text-2xl font-black text-[#06D6C7] font-heading mt-1">
              {proteinConsumedG.toFixed(1)} g
            </strong>
          </div>

          <div className="p-4 rounded-2xl bg-[#101629]/85 border border-[#A3E635]/40">
            <span className="block text-[11px] font-semibold text-[#A3E635]">Protein Remaining</span>
            <strong className="block text-2xl font-black text-[#A3E635] font-heading mt-1">
              {remaining.toFixed(1)} g
            </strong>
          </div>
        </div>
      </div>

      <p className="text-[11px] text-[#AAB5CC]">
        Suggested target for <strong className="text-[#F8FAFC]">{weightKg} kg</strong> ({goalMeta.label}):{' '}
        <strong className="text-[#06D6C7]">{suggestedProteinG} g/day</strong> (estimate). Automatically updates
        whenever scanned meals are added.
      </p>
    </section>
  );
}
