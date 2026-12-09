'use client';

import React, { useState } from 'react';
import { FoodLogEntry, MealType } from '@/lib/types';
import {
  UtensilsCrossed,
  Trash2,
  Edit3,
  Check,
  X,
  Flame,
  Dumbbell,
} from 'lucide-react';

interface DailyFoodTrackerProps {
  logs: FoodLogEntry[];
  onUpdatePortion: (id: string, newWeightGrams: number, mealType: MealType) => Promise<void> | void;
  onDeleteLog: (id: string) => Promise<void> | void;
}

const MEAL_SECTIONS: { key: MealType; label: string }[] = [
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'lunch', label: 'Lunch' },
  { key: 'dinner', label: 'Dinner' },
  { key: 'snacks', label: 'Snacks' },
];

export function DailyFoodTracker({
  logs,
  onUpdatePortion,
  onDeleteLog,
}: DailyFoodTrackerProps) {
  const [selectedDate, setSelectedDate] = useState<string>(() =>
    new Date().toISOString().split('T')[0]
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editGrams, setEditGrams] = useState<number>(100);
  const [editMealType, setEditMealType] = useState<MealType>('lunch');

  const dayLogs = logs.filter((entry) => {
    try {
      return new Date(entry.logged_at).toISOString().split('T')[0] === selectedDate;
    } catch {
      return false;
    }
  });

  const startEdit = (entry: FoodLogEntry) => {
    setEditingId(entry.id);
    setEditGrams(entry.weight_grams || 100);
    setEditMealType(entry.meal_type);
  };

  const handleSaveEdit = async (id: string) => {
    if (Number.isFinite(editGrams) && editGrams > 0) {
      await onUpdatePortion(id, editGrams, editMealType);
    }
    setEditingId(null);
  };

  return (
    <div className="rounded-3xl glass-panel border border-slate-800 p-6 sm:p-7 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#34415E] pb-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#06D6C7]/20 to-[#8B5CF6]/20 border border-[#06D6C7]/40 text-[#06D6C7] flex items-center justify-center">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-[#F8FAFC] font-heading">
              Daily Food Tracker
            </h3>
            <p className="text-xs text-[#AAB5CC]">
              Organize meals into Breakfast, Lunch, Dinner &amp; Snacks, edit portions, or remove entries.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs text-[#AAB5CC] font-semibold">Date:</label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-[#151F35] border border-[#34415E] text-[#F8FAFC] text-xs focus:outline-none"
          />
        </div>
      </div>

      {dayLogs.length === 0 ? (
        <div className="py-10 text-center space-y-2">
          <p className="text-sm font-semibold text-slate-300">
            No meals logged for {selectedDate}
          </p>
          <p className="text-xs text-slate-500">
            Scan or upload a food image above, then save it to Breakfast, Lunch, Dinner, or Snacks.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {MEAL_SECTIONS.map((section) => {
            const entries = dayLogs.filter((l) => l.meal_type === section.key);
            const sectionCalories = Math.round(
              entries.reduce((acc, e) => acc + (e.totals.macronutrients.calories_kcal || 0), 0)
            );
            const sectionProtein =
              Math.round(
                entries.reduce((acc, e) => acc + (e.totals.macronutrients.protein_g || 0), 0) * 10
              ) / 10;

            return (
              <div
                key={section.key}
                className="rounded-2xl bg-slate-950/60 border border-slate-800 p-4 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2.5">
                  <h4 className="text-sm font-extrabold text-white font-heading">
                    {section.label}
                  </h4>
                  <div className="flex items-center gap-3 text-[11px]">
                    <span className="text-[#06D6C7] font-bold flex items-center gap-1">
                      <Dumbbell className="w-3 h-3" />
                      {sectionProtein} g
                    </span>
                    <span className="text-[#A3E635] font-bold flex items-center gap-1">
                      <Flame className="w-3 h-3 text-[#FF6685]" />
                      {sectionCalories} kcal
                    </span>
                  </div>
                </div>

                {entries.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3">No items logged for {section.label.toLowerCase()}.</p>
                ) : (
                  <div className="space-y-2.5">
                    {entries.map((entry) => {
                      const isEditing = editingId === entry.id;
                      const cal = entry.totals.macronutrients.calories_kcal;
                      const prot = entry.totals.macronutrients.protein_g;

                      return (
                        <div
                          key={entry.id}
                          className="p-3 rounded-xl bg-slate-900/80 border border-slate-800/90 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate">
                                {entry.food_name}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                {entry.weight_grams} g •{' '}
                                {cal !== null ? `${Math.round(cal)} kcal` : 'Cal: N/A'} •{' '}
                                <span className="text-emerald-400 font-semibold">
                                  {prot !== null ? `${prot.toFixed(1)} g protein` : 'Protein: N/A'}
                                </span>
                              </p>
                            </div>

                            {!isEditing && (
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => startEdit(entry)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-slate-800 transition-colors"
                                  title="Edit portion size"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteLog(entry.id)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 transition-colors"
                                  title="Delete entry"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>

                          {isEditing && (
                            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-800">
                              <input
                                type="number"
                                min={5}
                                max={5000}
                                value={editGrams}
                                onChange={(e) => setEditGrams(Number(e.target.value))}
                                className="w-24 px-2.5 py-1 rounded-lg bg-slate-950 border border-emerald-500 text-white text-xs"
                              />
                              <span className="text-[11px] text-slate-400">g</span>
                              <select
                                value={editMealType}
                                onChange={(e) => setEditMealType(e.target.value as MealType)}
                                className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-white text-xs capitalize"
                              >
                                {MEAL_SECTIONS.map((m) => (
                                  <option key={m.key} value={m.key}>
                                    {m.label}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => handleSaveEdit(entry.id)}
                                className="p-1.5 rounded-lg bg-emerald-500 text-dark-bg font-bold"
                                title="Save portion"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="p-1.5 rounded-lg bg-slate-800 text-slate-300"
                                title="Cancel"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
