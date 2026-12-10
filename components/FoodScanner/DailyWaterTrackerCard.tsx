'use client';

import React, { useState, useEffect } from 'react';
import { GlassWater, Plus, Edit3, Trash2, Check, X } from 'lucide-react';
import { WaterIntakeEntry } from '@/lib/types';

interface DailyWaterTrackerCardProps {
  selectedDate: string;
  waterGoalMl: number;
  entries: WaterIntakeEntry[];
  onAddWater: (amountMl: number) => Promise<void> | void;
  onUpdateEntry: (id: string, amountMl: number) => Promise<void> | void;
  onDeleteEntry: (id: string) => Promise<void> | void;
  onUpdateGoalMl: (goalMl: number) => Promise<void> | void;
}

export function DailyWaterTrackerCard({
  selectedDate,
  waterGoalMl,
  entries,
  onAddWater,
  onUpdateEntry,
  onDeleteEntry,
  onUpdateGoalMl,
}: DailyWaterTrackerCardProps) {
  const [customMl, setCustomMl] = useState<string>('');
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalLitresInput, setGoalLitresInput] = useState<number>(
    Math.round((waterGoalMl / 1000) * 10) / 10
  );
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editEntryMl, setEditEntryMl] = useState<number>(250);

  useEffect(() => {
    setGoalLitresInput(Math.round((waterGoalMl / 1000) * 10) / 10);
  }, [waterGoalMl]);

  const consumedMl = entries.reduce((sum, e) => sum + (e.amount_ml || 0), 0);
  const remainingMl = Math.max(0, waterGoalMl - consumedMl);
  const pct = Math.min(100, Math.round((consumedMl / Math.max(1, waterGoalMl)) * 100));

  const formatLitres = (ml: number) => {
    const l = ml / 1000;
    return `${Number.isInteger(l) ? l.toFixed(0) : l.toFixed(2).replace(/0$/, '')} L`;
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const ml = Math.round(Number(goalLitresInput) * 1000);
    if (Number.isFinite(ml) && ml >= 500 && ml <= 8000) {
      await onUpdateGoalMl(ml);
    }
    setEditingGoal(false);
  };

  const handleCustomAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.round(Number(customMl));
    if (!Number.isFinite(amt) || amt <= 0) return;
    await onAddWater(amt);
    setCustomMl('');
  };

  return (
    <section
      id="daily-water-tracker"
      className="rounded-3xl glass-panel border border-[#34415E] hover:border-sky-400/50 transition-colors p-6 sm:p-7 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
            Section 5 • Daily Water Tracker ({selectedDate})
          </span>
          <h2 className="text-xl font-extrabold text-[#F8FAFC] font-heading flex items-center gap-2">
            <GlassWater className="w-5 h-5 text-sky-400" />
            DAILY WATER INTAKE
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setEditingGoal((v) => !v)}
          className="px-3.5 py-1.5 rounded-xl bg-[#151F35] hover:bg-[#202D49] border border-[#34415E] text-xs font-bold text-sky-400 inline-flex items-center gap-1.5"
        >
          <Edit3 className="w-3.5 h-3.5" />
          <span>{editingGoal ? 'Cancel' : 'Edit Goal'}</span>
        </button>
      </div>

      {editingGoal && (
        <form
          onSubmit={handleSaveGoal}
          className="p-4 rounded-2xl bg-[#101629]/90 border border-sky-400/40 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <label className="text-xs font-semibold text-[#AAB5CC]">Daily Water Goal:</label>
            <input
              type="number"
              step="0.25"
              min={0.5}
              max={8}
              value={goalLitresInput}
              onChange={(e) => setGoalLitresInput(Number(e.target.value))}
              className="w-24 px-3 py-1.5 rounded-xl bg-[#151F35] border border-sky-400 text-sm font-bold text-[#F8FAFC]"
            />
            <span className="text-xs text-[#AAB5CC]">Litres</span>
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

      {/* Goal / Consumed / Remaining in Litres */}
      <div className="grid grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-[#101629]/85 border border-[#34415E]">
          <span className="block text-[11px] font-semibold text-[#AAB5CC]">Daily Water Goal</span>
          <strong className="block text-xl sm:text-2xl font-black text-[#F8FAFC] font-heading mt-1">
            {formatLitres(waterGoalMl)}
          </strong>
        </div>

        <div className="p-4 rounded-2xl bg-[#101629]/85 border border-sky-400/40">
          <span className="block text-[11px] font-semibold text-sky-400">Consumed</span>
          <strong className="block text-xl sm:text-2xl font-black text-sky-400 font-heading mt-1">
            {formatLitres(consumedMl)}
          </strong>
        </div>

        <div className="p-4 rounded-2xl bg-[#101629]/85 border border-[#34415E]">
          <span className="block text-[11px] font-semibold text-[#A3E635]">Remaining</span>
          <strong className="block text-xl sm:text-2xl font-black text-[#A3E635] font-heading mt-1">
            {formatLitres(remainingMl)}
          </strong>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-[#AAB5CC]">
          <span>{consumedMl} ml / {waterGoalMl} ml</span>
          <span className="font-bold text-sky-400">{pct}%</span>
        </div>
        <div className="w-full h-3.5 rounded-full bg-[#101629] overflow-hidden border border-[#34415E]/70">
          <div
            className="h-full rounded-full bg-gradient-to-r from-sky-400 to-[#06D6C7] transition-all duration-500"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* Quick Add Buttons + Custom Amount */}
      <div className="flex flex-wrap items-center gap-2">
        {[250, 500, 750].map((amt) => (
          <button
            key={amt}
            type="button"
            onClick={() => onAddWater(amt)}
            className="px-4 py-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/45 text-sky-300 text-xs font-extrabold inline-flex items-center gap-1 transition-all active:scale-95"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{amt} ml</span>
          </button>
        ))}

        <form onSubmit={handleCustomAdd} className="flex items-center gap-1.5 ml-auto">
          <input
            type="number"
            min={50}
            max={3000}
            placeholder="Custom ml"
            value={customMl}
            onChange={(e) => setCustomMl(e.target.value)}
            className="w-28 px-3 py-2 rounded-xl bg-[#151F35] border border-[#34415E] focus:border-sky-400 text-xs text-[#F8FAFC] focus:outline-none"
          />
          <button
            type="submit"
            className="px-3.5 py-2 rounded-xl bg-[#151F35] hover:bg-[#202D49] border border-[#34415E] text-xs font-bold text-[#F8FAFC]"
          >
            Add
          </button>
        </form>
      </div>

      {/* Editable Water Log Entries */}
      {entries.length > 0 && (
        <div className="pt-2 border-t border-[#34415E]/60 space-y-2">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-[#AAB5CC]">
            Water Entries ({entries.length})
          </span>
          <div className="flex flex-wrap gap-2">
            {entries.map((entry) => {
              const isEd = editingEntryId === entry.id;
              return (
                <div
                  key={entry.id}
                  className="px-3 py-1.5 rounded-xl bg-[#101629]/85 border border-[#34415E] flex items-center gap-2 text-xs"
                >
                  {isEd ? (
                    <>
                      <input
                        type="number"
                        min={50}
                        max={3000}
                        value={editEntryMl}
                        onChange={(e) => setEditEntryMl(Number(e.target.value))}
                        className="w-16 px-2 py-0.5 rounded bg-[#151F35] border border-sky-400 text-xs text-[#F8FAFC]"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          if (editEntryMl > 0) await onUpdateEntry(entry.id, editEntryMl);
                          setEditingEntryId(null);
                        }}
                        className="text-[#A3E635]"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingEntryId(null)}
                        className="text-[#AAB5CC]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : (
                    <>
                      <span className="font-bold text-sky-300">{entry.amount_ml} ml</span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEntryId(entry.id);
                          setEditEntryMl(entry.amount_ml);
                        }}
                        className="text-[#AAB5CC] hover:text-sky-300"
                        title="Correct water amount"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        className="text-[#AAB5CC] hover:text-[#FF6685]"
                        title="Remove water entry"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
