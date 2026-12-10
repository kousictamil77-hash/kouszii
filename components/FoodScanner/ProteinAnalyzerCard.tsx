'use client';

import React, { useState } from 'react';
import { Dumbbell, Edit3, Check, Flame, Scale, Target, Sparkles, Percent } from 'lucide-react';
import { FoodAnalysisResult } from '@/lib/types';

interface ProteinAnalyzerCardProps {
  analysis: FoodAnalysisResult;
  todayProteinConsumed: number;
  dailyProteinTarget: number;
  onUpdateProteinTarget: (newTarget: number) => void;
}

export function ProteinAnalyzerCard({
  analysis,
  todayProteinConsumed,
  dailyProteinTarget,
  onUpdateProteinTarget,
}: ProteinAnalyzerCardProps) {
  const [editingTarget, setEditingTarget] = useState(false);
  const [targetInput, setTargetInput] = useState<number>(dailyProteinTarget);

  const proteinServing = analysis.totals.macronutrients.protein_g;
  const proteinPer100g = analysis.per_100g_totals.macronutrients.protein_g;
  const caloriesServing = analysis.totals.macronutrients.calories_kcal;
  const caloriesPer100g = analysis.per_100g_totals.macronutrients.calories_kcal;

  const proteinTargetPct =
    proteinServing !== null && dailyProteinTarget > 0
      ? Math.round((proteinServing / dailyProteinTarget) * 1000) / 10
      : null;

  const consumedAfterMeal =
    Math.round((todayProteinConsumed + (proteinServing || 0)) * 10) / 10;
  const remainingCurrent = Math.max(
    0,
    Math.round((dailyProteinTarget - todayProteinConsumed) * 10) / 10
  );
  const pctToday = Math.min(
    100,
    Math.round((todayProteinConsumed / Math.max(1, dailyProteinTarget)) * 100)
  );
  const pctWithMeal = Math.min(
    100,
    Math.round((consumedAfterMeal / Math.max(1, dailyProteinTarget)) * 100)
  );

  const handleSaveTarget = () => {
    if (Number.isFinite(targetInput) && targetInput >= 20 && targetInput <= 400) {
      onUpdateProteinTarget(Math.round(targetInput));
    }
    setEditingTarget(false);
  };

  return (
    <div className="rounded-3xl bg-gradient-to-br from-[#8B5CF6]/20 via-[#202D49] to-[#151F35] border border-[#06D6C7]/45 p-6 sm:p-7 shadow-glass space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#06D6C7]/25 to-[#8B5CF6]/25 border border-[#06D6C7]/45 text-[#06D6C7] flex items-center justify-center">
            <Dumbbell className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#06D6C7]">
              Protein &amp; Calorie Serving Analyzer
            </span>
            <h3 className="text-lg sm:text-xl font-extrabold text-[#F8FAFC] font-heading">
              {analysis.meal_title}
            </h3>
          </div>
        </div>

        <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-[#8B5CF6]/20 border border-[#8B5CF6]/45 text-[#F8FAFC] text-xs font-bold">
          Est. Portion: {analysis.total_weight_grams} g
        </span>
      </div>

      {/* Key Serving Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="p-4 rounded-2xl bg-[#101629]/80 border border-[#06D6C7]/40 space-y-1">
          <span className="text-[11px] text-[#AAB5CC] font-semibold">Protein / Serving</span>
          <div className="text-2xl font-black text-[#06D6C7] font-heading">
            {proteinServing !== null ? `${proteinServing.toFixed(1)} g` : 'Not available'}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#101629]/80 border border-[#34415E] space-y-1">
          <span className="text-[11px] text-[#AAB5CC] font-semibold">Protein / 100 g</span>
          <div className="text-2xl font-black text-[#F8FAFC] font-heading">
            {proteinPer100g !== null ? `${proteinPer100g.toFixed(1)} g` : 'Not available'}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#101629]/80 border border-[#34415E] space-y-1">
          <span className="text-[11px] text-[#AAB5CC] font-semibold flex items-center gap-1">
            <Percent className="w-3.5 h-3.5 text-[#8B5CF6]" />
            Daily Protein %
          </span>
          <div className="text-2xl font-black text-[#8B5CF6] font-heading">
            {proteinTargetPct !== null ? `${proteinTargetPct}%` : 'Not available'}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#101629]/80 border border-[#34415E] space-y-1">
          <span className="text-[11px] text-[#AAB5CC] font-semibold flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-[#FF6685]" />
            Calories / Serving
          </span>
          <div className="text-2xl font-black text-[#A3E635] font-heading">
            {caloriesServing !== null ? `${Math.round(caloriesServing)} kcal` : 'Not available'}
          </div>
          <span className="block text-[10px] text-[#AAB5CC]">
            {caloriesPer100g !== null ? `${Math.round(caloriesPer100g)} kcal / 100g` : ''}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-[#101629]/80 border border-[#34415E] space-y-1 col-span-2 lg:col-span-1">
          <span className="text-[11px] text-[#AAB5CC] font-semibold flex items-center gap-1">
            <Scale className="w-3.5 h-3.5 text-[#06D6C7]" />
            Estimated Portion
          </span>
          <div className="text-2xl font-black text-[#F8FAFC] font-heading">
            {analysis.total_weight_grams} g
          </div>
        </div>
      </div>

      {/* Daily Protein Goal & Remaining Tracker */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#101629]/85 border border-[#34415E] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-[#AAB5CC] font-semibold">
            <Target className="w-4 h-4 text-[#06D6C7]" />
            <span>Daily Protein Target:</span>
            {editingTarget ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={20}
                  max={400}
                  value={targetInput}
                  onChange={(e) => setTargetInput(Number(e.target.value))}
                  className="w-20 px-2 py-1 rounded-lg bg-[#151F35] border border-[#06D6C7] text-[#F8FAFC] text-xs font-bold"
                />
                <span className="text-[#AAB5CC]">g</span>
                <button
                  type="button"
                  onClick={handleSaveTarget}
                  className="p-1.5 rounded-lg bg-[#06D6C7] text-[#101629] font-bold hover:opacity-90"
                  title="Save protein goal"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setTargetInput(dailyProteinTarget);
                  setEditingTarget(true);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#202D49] hover:bg-[#151F35] text-[#06D6C7] font-bold border border-[#34415E]"
              >
                <span>{dailyProteinTarget} g</span>
                <Edit3 className="w-3 h-3" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-4 text-xs">
            <span className="text-[#AAB5CC]">
              Consumed Today:{' '}
              <strong className="text-[#F8FAFC]">{todayProteinConsumed.toFixed(1)} g</strong>
            </span>
            <span className="text-[#AAB5CC]">
              Remaining:{' '}
              <strong className="text-[#A3E635]">{remainingCurrent.toFixed(1)} g</strong>
            </span>
          </div>
        </div>

        {/* Stacked Progress Bar: Today + This Scanned Meal */}
        <div className="w-full h-3 rounded-full bg-[#151F35] overflow-hidden relative border border-[#34415E]/70">
          <div
            className="absolute inset-y-0 left-0 bg-[#8B5CF6]/45 rounded-full transition-all duration-500"
            style={{ width: `${pctWithMeal}%` }}
          />
          <div
            className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#06D6C7] via-[#3B82F6] to-[#8B5CF6] rounded-full transition-all duration-500"
            style={{ width: `${pctToday}%` }}
          />
        </div>

        {proteinServing !== null && (
          <p className="text-[11px] text-[#AAB5CC] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#06D6C7] shrink-0" />
            <span>
              Saving this meal brings today&apos;s protein intake to{' '}
              <strong className="text-[#06D6C7]">{consumedAfterMeal.toFixed(1)} g</strong> (
              {pctWithMeal}% of your {dailyProteinTarget} g goal).
            </span>
          </p>
        )}
      </div>
    </div>
  );
}
