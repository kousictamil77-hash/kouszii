'use client';

import React, { useState } from 'react';
import {
  DailyNutritionSummary,
  FoodLogEntry,
  WeeklyNutritionDay,
} from '@/lib/types';
import { sumNutrientBreakdowns } from '@/lib/nutrition/scaling';
import { Flame, Dumbbell, Wheat, Droplets, Pill, BarChart3, Leaf } from 'lucide-react';

interface NutritionChartsProps {
  todaySummary: DailyNutritionSummary;
  weeklySummary: WeeklyNutritionDay[];
  todayLogs: FoodLogEntry[];
}

export function NutritionCharts({
  todaySummary,
  weeklySummary,
  todayLogs,
}: NutritionChartsProps) {
  const [weeklyMetric, setWeeklyMetric] = useState<'protein' | 'calories'>('protein');

  const proteinPct = Math.min(
    100,
    Math.round((todaySummary.protein_g / Math.max(1, todaySummary.daily_protein_target)) * 100)
  );
  const caloriesPct = Math.min(
    100,
    Math.round((todaySummary.calories_kcal / Math.max(1, todaySummary.daily_calorie_target)) * 100)
  );
  const carbsPct = Math.min(
    100,
    Math.round((todaySummary.carbs_g / Math.max(1, todaySummary.daily_carbs_target)) * 100)
  );
  const fatPct = Math.min(
    100,
    Math.round((todaySummary.total_fat_g / Math.max(1, todaySummary.daily_fat_target)) * 100)
  );
  const fiberTarget = todaySummary.daily_fiber_target || 28;
  const fiberPct = Math.min(
    100,
    Math.round((todaySummary.fiber_g / Math.max(1, fiberTarget)) * 100)
  );

  // Sum today's available micronutrients & vitamins across today's logged foods
  const todayCombinedNutrients = sumNutrientBreakdowns(todayLogs.map((l) => l.totals));

  const maxWeeklyValue = Math.max(
    1,
    ...weeklySummary.map((d) =>
      weeklyMetric === 'protein' ? d.protein_g : d.calories_kcal
    )
  );

  const fmt = (val: number | null | undefined, unit: string, dec = 1) =>
    typeof val === 'number' && Number.isFinite(val)
      ? `${dec === 0 ? Math.round(val) : val.toFixed(dec)} ${unit}`
      : 'Not available';

  const circleRadius = 38;
  const circleCircumference = 2 * Math.PI * circleRadius;
  const proteinStrokeOffset =
    circleCircumference - (proteinPct / 100) * circleCircumference;
  const calorieStrokeOffset =
    circleCircumference - (caloriesPct / 100) * circleCircumference;

  return (
    <div className="space-y-6">
      {/* Macro Progress Charts Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Protein Progress Ring Card */}
        <div className="rounded-3xl bg-gradient-to-br from-[#06D6C7]/16 via-[#202D49] to-[#151F35] border border-[#34415E] hover:border-[#06D6C7]/60 transition-all p-5 flex items-center gap-3.5 shadow-glass">
          <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 96 96">
              <circle
                cx="48"
                cy="48"
                r={circleRadius}
                stroke="rgba(16,22,41,0.9)"
                strokeWidth="8"
                fill="none"
              />
              <circle
                cx="48"
                cy="48"
                r={circleRadius}
                stroke="#06D6C7"
                strokeWidth="8"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={circleCircumference}
                strokeDashoffset={proteinStrokeOffset}
                className="transition-all duration-700"
              />
            </svg>
            <span className="absolute text-xs font-black text-[#06D6C7]">{proteinPct}%</span>
          </div>
          <div className="space-y-0.5 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#06D6C7] flex items-center gap-1">
              <Dumbbell className="w-3 h-3" />
              Protein
            </span>
            <div className="text-lg font-black text-[#F8FAFC] font-heading">
              {todaySummary.protein_g.toFixed(1)} g
            </div>
            <p className="text-[10px] text-[#AAB5CC]">
              of {todaySummary.daily_protein_target} g
            </p>
          </div>
        </div>

        {/* Calories Progress Ring Card */}
        <div className="rounded-3xl bg-gradient-to-br from-[#A3E635]/14 via-[#202D49] to-[#151F35] border border-[#34415E] hover:border-[#A3E635]/60 transition-all p-5 flex items-center gap-3.5 shadow-glass">
          <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
            <svg className="w-20 h-20 -rotate-90" viewBox="0 0 96 96">
              <circle
                cx="48"
                cy="48"
                r={circleRadius}
                stroke="rgba(16,22,41,0.9)"
                strokeWidth="8"
                fill="none"
              />
              <circle
                cx="48"
                cy="48"
                r={circleRadius}
                stroke="#A3E635"
                strokeWidth="8"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={circleCircumference}
                strokeDashoffset={calorieStrokeOffset}
                className="transition-all duration-700"
              />
            </svg>
            <span className="absolute text-xs font-black text-[#A3E635]">{caloriesPct}%</span>
          </div>
          <div className="space-y-0.5 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#A3E635] flex items-center gap-1">
              <Flame className="w-3 h-3 text-[#FF6685]" />
              Calories
            </span>
            <div className="text-lg font-black text-[#F8FAFC] font-heading">
              {todaySummary.calories_kcal.toLocaleString()}
            </div>
            <p className="text-[10px] text-[#AAB5CC]">
              of {todaySummary.daily_calorie_target.toLocaleString()} kcal
            </p>
          </div>
        </div>

        {/* Carbohydrates Card */}
        <div className="rounded-3xl glass-panel glass-panel-hover border border-[#34415E] p-5 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#8B5CF6] flex items-center gap-1">
              <Wheat className="w-3.5 h-3.5" />
              Carbs
            </span>
            <span className="text-xs font-bold text-[#F8FAFC]">{carbsPct}%</span>
          </div>
          <div>
            <div className="text-2xl font-black text-[#F8FAFC] font-heading">
              {todaySummary.carbs_g.toFixed(1)} <span className="text-xs text-[#AAB5CC] font-normal">g</span>
            </div>
            <p className="text-[11px] text-[#AAB5CC]">
              Target: {todaySummary.daily_carbs_target} g
            </p>
          </div>
          <div className="w-full h-2.5 rounded-full bg-[#101629] overflow-hidden border border-[#34415E]/60">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#06D6C7] transition-all duration-500"
              style={{ width: `${carbsPct}%` }}
            />
          </div>
        </div>

        {/* Total Fat Card */}
        <div className="rounded-3xl glass-panel glass-panel-hover border border-[#34415E] p-5 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#FF6685] flex items-center gap-1">
              <Droplets className="w-3.5 h-3.5" />
              Total Fat
            </span>
            <span className="text-xs font-bold text-[#F8FAFC]">{fatPct}%</span>
          </div>
          <div>
            <div className="text-2xl font-black text-[#F8FAFC] font-heading">
              {todaySummary.total_fat_g.toFixed(1)} <span className="text-xs text-[#AAB5CC] font-normal">g</span>
            </div>
            <p className="text-[11px] text-[#AAB5CC]">
              Target: {todaySummary.daily_fat_target} g • Sat: {todaySummary.saturated_fat_g.toFixed(1)} g
            </p>
          </div>
          <div className="w-full h-2.5 rounded-full bg-[#101629] overflow-hidden border border-[#34415E]/60">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#FF6685] to-[#8B5CF6] transition-all duration-500"
              style={{ width: `${fatPct}%` }}
            />
          </div>
        </div>

        {/* Dietary Fibre Card */}
        <div className="rounded-3xl glass-panel glass-panel-hover border border-[#34415E] p-5 flex flex-col justify-between space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1">
              <Leaf className="w-3.5 h-3.5" />
              Fibre
            </span>
            <span className="text-xs font-bold text-[#F8FAFC]">{fiberPct}%</span>
          </div>
          <div>
            <div className="text-2xl font-black text-[#F8FAFC] font-heading">
              {todaySummary.fiber_g.toFixed(1)} <span className="text-xs text-[#AAB5CC] font-normal">g</span>
            </div>
            <p className="text-[11px] text-[#AAB5CC]">
              Target: {fiberTarget} g • Sugar: {todaySummary.sugar_g.toFixed(1)} g
            </p>
          </div>
          <div className="w-full h-2.5 rounded-full bg-[#101629] overflow-hidden border border-[#34415E]/60">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-[#A3E635] transition-all duration-500"
              style={{ width: `${fiberPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* 7-Day Weekly Nutrition Chart + Today's Complete Vitamins & Minerals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 7-Day Protein / Calories Bar Chart */}
        <div className="lg:col-span-6 rounded-3xl glass-panel border border-slate-800 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-white font-heading flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-emerald-400" />
                7-Day Nutrition Trend
              </h3>
              <p className="text-[11px] text-slate-400">
                Daily {weeklyMetric === 'protein' ? 'protein (g)' : 'calorie (kcal)'} intake across the last 7 days
              </p>
            </div>

            <div className="flex items-center gap-1.5 bg-slate-900 p-1 rounded-xl border border-slate-800">
              <button
                type="button"
                onClick={() => setWeeklyMetric('protein')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                  weeklyMetric === 'protein'
                    ? 'bg-gradient-to-r from-[#06D6C7] to-[#8B5CF6] text-white'
                    : 'text-[#AAB5CC] hover:text-[#F8FAFC]'
                }`}
              >
                Protein (g)
              </button>
              <button
                type="button"
                onClick={() => setWeeklyMetric('calories')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                  weeklyMetric === 'calories'
                    ? 'bg-gradient-to-r from-[#06D6C7] to-[#8B5CF6] text-white'
                    : 'text-[#AAB5CC] hover:text-[#F8FAFC]'
                }`}
              >
                Calories (kcal)
              </button>
            </div>
          </div>

          <div className="h-52 flex items-end justify-between gap-2 pt-4 border-b border-[#34415E] pb-2">
            {weeklySummary.map((day) => {
              const val = weeklyMetric === 'protein' ? day.protein_g : day.calories_kcal;
              const heightPct = val > 0 ? Math.max(8, Math.round((val / maxWeeklyValue) * 100)) : 4;
              return (
                <div key={day.date} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[10px] font-bold text-[#06D6C7]">
                    {val > 0 ? (weeklyMetric === 'protein' ? `${val}g` : val) : '0'}
                  </span>
                  <div className="w-full max-w-[38px] h-36 bg-[#101629] rounded-xl flex items-end overflow-hidden border border-[#34415E]/80">
                    <div
                      className={`w-full rounded-t-xl transition-all duration-500 ${
                        val > 0
                          ? 'bg-gradient-to-t from-[#8B5CF6] via-[#3B82F6] to-[#06D6C7]'
                          : 'bg-[#151F35]'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-[#AAB5CC]">{day.day_label}</span>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-3 text-center text-xs">
            <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800">
              <span className="block text-[10px] text-slate-400">Today Fibre</span>
              <strong className="text-white">{todaySummary.fiber_g.toFixed(1)} g</strong>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800">
              <span className="block text-[10px] text-slate-400">Today Sugar</span>
              <strong className="text-white">{todaySummary.sugar_g.toFixed(1)} g</strong>
            </div>
            <div className="p-2.5 rounded-xl bg-slate-900/70 border border-slate-800">
              <span className="block text-[10px] text-slate-400">Meals Logged Today</span>
              <strong className="text-emerald-400">{todaySummary.entries_count}</strong>
            </div>
          </div>
        </div>

        {/* Today's Complete Vitamins & Minerals Summary */}
        <div className="lg:col-span-6 rounded-3xl glass-panel border border-slate-800 p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-base font-extrabold text-white font-heading flex items-center gap-2">
              <Pill className="w-4 h-4 text-emerald-400" />
              Today&apos;s Vitamins &amp; Minerals Total
            </h3>
            <span className="text-[10px] text-slate-400">Aggregated from today&apos;s meals</span>
          </div>

          {todayLogs.length === 0 ? (
            <p className="text-xs text-slate-400 py-10 text-center">
              Save a scanned meal to view today&apos;s aggregated mineral, vitamin, and omega breakdown.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2 text-xs">
              {[
                ['Calcium', fmt(todayCombinedNutrients.micronutrients.calcium_mg, 'mg', 0)],
                ['Iron', fmt(todayCombinedNutrients.micronutrients.iron_mg, 'mg', 1)],
                ['Magnesium', fmt(todayCombinedNutrients.micronutrients.magnesium_mg, 'mg', 0)],
                ['Potassium', fmt(todayCombinedNutrients.micronutrients.potassium_mg, 'mg', 0)],
                ['Sodium', fmt(todayCombinedNutrients.micronutrients.sodium_mg, 'mg', 0)],
                ['Zinc', fmt(todayCombinedNutrients.micronutrients.zinc_mg, 'mg', 1)],
                ['Phosphorus', fmt(todayCombinedNutrients.micronutrients.phosphorus_mg, 'mg', 0)],
                ['Selenium', fmt(todayCombinedNutrients.micronutrients.selenium_mcg, 'µg', 1)],
                ['Copper', fmt(todayCombinedNutrients.micronutrients.copper_mg, 'mg', 2)],
                ['Manganese', fmt(todayCombinedNutrients.micronutrients.manganese_mg, 'mg', 2)],
                ['Vit A', fmt(todayCombinedNutrients.vitamins.vitamin_a_mcg, 'µg', 0)],
                ['Vit B1', fmt(todayCombinedNutrients.vitamins.vitamin_b1_mg, 'mg', 2)],
                ['Vit B2', fmt(todayCombinedNutrients.vitamins.vitamin_b2_mg, 'mg', 2)],
                ['Vit B3', fmt(todayCombinedNutrients.vitamins.vitamin_b3_mg, 'mg', 1)],
                ['Vit B5', fmt(todayCombinedNutrients.vitamins.vitamin_b5_mg, 'mg', 2)],
                ['Vit B6', fmt(todayCombinedNutrients.vitamins.vitamin_b6_mg, 'mg', 2)],
                ['Vit B9', fmt(todayCombinedNutrients.vitamins.vitamin_b9_mcg, 'µg', 0)],
                ['Vit B12', fmt(todayCombinedNutrients.vitamins.vitamin_b12_mcg, 'µg', 2)],
                ['Vit C', fmt(todayCombinedNutrients.vitamins.vitamin_c_mg, 'mg', 1)],
                ['Vit D', fmt(todayCombinedNutrients.vitamins.vitamin_d_mcg, 'µg', 1)],
                ['Vit E', fmt(todayCombinedNutrients.vitamins.vitamin_e_mg, 'mg', 1)],
                ['Vit K', fmt(todayCombinedNutrients.vitamins.vitamin_k_mcg, 'µg', 1)],
                ['Cholesterol', fmt(todayCombinedNutrients.other_nutrients?.cholesterol_mg, 'mg', 0)],
                ['Omega-3', fmt(todayCombinedNutrients.other_nutrients?.omega_3_g, 'g', 2)],
              ].map(([label, val]) => (
                <div
                  key={label}
                  className="flex items-center justify-between py-1 border-b border-slate-800/50"
                >
                  <span className="text-slate-400 truncate pr-1">{label}</span>
                  <span
                    className={
                      val === 'Not available' ? 'text-slate-500 italic text-[10px]' : 'text-white font-bold shrink-0'
                    }
                  >
                    {val}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
