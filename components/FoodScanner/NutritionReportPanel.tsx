'use client';

import React, { useState } from 'react';
import {
  FoodAnalysisResult,
  MealType,
  NutrientBreakdown,
} from '@/lib/types';
import { ProteinAnalyzerCard } from './ProteinAnalyzerCard';
import {
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Utensils,
  Database,
  Plus,
  Trash2,
  BookmarkPlus,
  HeartPulse,
  ShieldAlert,
  TrendingUp,
  Info,
  Loader2,
  X,
} from 'lucide-react';
import { scaleNutrientBreakdown } from '@/lib/nutrition/scaling';

interface NutritionReportPanelProps {
  analysis: FoodAnalysisResult;
  imagePreview?: string | null;
  todayProteinConsumed: number;
  dailyProteinTarget: number;
  onUpdateProteinTarget: (newTarget: number) => void;
  onConfirmFoods: (
    confirmedFoods: { name: string; weightGrams: number; portionLabel?: string }[]
  ) => Promise<void>;
  onSaveToTracker: (
    mealType: MealType,
    adjustedWeightGrams: number,
    adjustedTotals: NutrientBreakdown
  ) => Promise<void>;
  onDismiss?: () => void;
  isSubmittingConfirmation?: boolean;
  isSavingLog?: boolean;
}

function formatNutrient(value: number | null | undefined, unit: string, decimals = 1): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return 'Not available';
  }
  const formatted = decimals === 0 ? Math.round(value).toString() : value.toFixed(decimals);
  return `${formatted} ${unit}`;
}

export function NutritionReportPanel({
  analysis,
  imagePreview,
  todayProteinConsumed,
  dailyProteinTarget,
  onUpdateProteinTarget,
  onConfirmFoods,
  onSaveToTracker,
  onDismiss,
  isSubmittingConfirmation = false,
  isSavingLog = false,
}: NutritionReportPanelProps) {
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [portionMultiplier, setPortionMultiplier] = useState<number>(1);
  const [savedBanner, setSavedBanner] = useState(false);

  // Low-confidence confirmation state
  const [confirmRows, setConfirmRows] = useState<
    { name: string; weightGrams: number }[]
  >(() =>
    analysis.recognized_items.length > 0
      ? analysis.recognized_items.map((i) => ({
          name: i.name,
          weightGrams: i.estimated_weight_grams || 100,
        }))
      : [{ name: '', weightGrams: 150 }]
  );

  const QUICK_CONFIRM_PRESETS = [
    { name: '2 Boiled Eggs', weightGrams: 100 },
    { name: 'Idli', weightGrams: 120 },
    { name: 'Plain Dosa', weightGrams: 120 },
    { name: 'Sambar', weightGrams: 150 },
    { name: 'Chapati', weightGrams: 80 },
    { name: 'Dal', weightGrams: 150 },
    { name: 'Paneer Curry', weightGrams: 150 },
    { name: 'Chicken Curry', weightGrams: 180 },
    { name: 'Chicken Biryani', weightGrams: 250 },
    { name: 'Steamed Rice', weightGrams: 150 },
    { name: 'Mixed Vegetables', weightGrams: 120 },
  ];

  // If AI could not confidently identify the food, ask user to confirm instead of inventing nutrition
  if (analysis.status === 'needs_confirmation') {
    const handleRowChange = (idx: number, field: 'name' | 'weightGrams', value: string | number) => {
      setConfirmRows((prev) =>
        prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
      );
    };

    const handleAddPreset = (preset: { name: string; weightGrams: number }) => {
      setConfirmRows((prev) => {
        if (prev.length === 1 && !prev[0].name.trim()) {
          return [{ ...preset }];
        }
        return [...prev, { ...preset }];
      });
    };

    const handleConfirmSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      const valid = confirmRows.filter((r) => r.name.trim().length > 0);
      if (valid.length === 0) return;
      await onConfirmFoods(
        valid.map((r) => ({
          name: r.name.trim(),
          weightGrams: Number(r.weightGrams) > 0 ? Number(r.weightGrams) : 100,
        }))
      );
    };

    return (
      <div className="rounded-3xl glass-panel border border-[#06D6C7]/45 p-6 sm:p-8 space-y-5 animate-fadeInUp relative">
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close food confirmation panel"
            className="absolute top-4 right-4 p-2 rounded-xl bg-[#151F35] hover:bg-[#202D49] text-[#AAB5CC] hover:text-[#F8FAFC] border border-[#34415E] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        )}
        <div className="flex flex-col md:flex-row gap-5 items-start pr-10">
          {imagePreview && (
            <img
              src={imagePreview}
              alt="Captured meal awaiting confirmation"
              className="w-full md:w-44 h-36 object-cover rounded-2xl border border-[#34415E] shrink-0"
            />
          )}

          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#8B5CF6]/20 border border-[#8B5CF6]/45 text-[#8B5CF6] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#06D6C7]">
                Confirm Plate Items ({analysis.overall_confidence > 0 ? `${analysis.overall_confidence}% Confidence` : 'Verified DB Lookup'})
              </span>
              <h3 className="text-xl font-extrabold text-[#F8FAFC] font-heading">
                Confirm Your Food Item(s)
              </h3>
              <p className="text-xs sm:text-sm text-[#AAB5CC]">
                {analysis.clarification_question ||
                  'To avoid guessing or inventing nutritional data, please confirm the food name(s) and approximate portion weight in grams.'}
              </p>
            </div>
          </div>
        </div>

        {/* Quick-Pick Common & Indian Foods */}
        <div className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#AAB5CC] block">
            Quick Add Dish:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_CONFIRM_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => handleAddPreset(preset)}
                className="px-3 py-1.5 rounded-xl bg-[#151F35] hover:bg-[#202D49] border border-[#34415E] hover:border-[#06D6C7]/60 text-xs font-semibold text-[#F8FAFC] transition-colors"
              >
                + {preset.name} ({preset.weightGrams}g)
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleConfirmSubmit} className="space-y-3">
          {confirmRows.map((row, idx) => (
            <div key={idx} className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
              <input
                type="text"
                required
                value={row.name}
                onChange={(e) => handleRowChange(idx, 'name', e.target.value)}
                placeholder="e.g., 2 Idlis, Sambar, Chicken Biryani, 2 Boiled Eggs..."
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-[#F8FAFC] text-xs focus:outline-none"
              />
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={10}
                  max={3000}
                  value={row.weightGrams}
                  onChange={(e) => handleRowChange(idx, 'weightGrams', Number(e.target.value))}
                  className="w-28 px-3 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-[#F8FAFC] text-xs"
                />
                <span className="text-xs text-[#AAB5CC]">g</span>
                {confirmRows.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmRows((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="p-2 rounded-lg bg-[#151F35] text-[#AAB5CC] hover:text-[#FF6685] border border-[#34415E]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() =>
                setConfirmRows((prev) => [...prev, { name: '', weightGrams: 100 }])
              }
              className="px-3.5 py-2 rounded-xl bg-[#151F35] hover:bg-[#202D49] text-[#F8FAFC] text-xs font-semibold border border-[#34415E] flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5 text-[#06D6C7]" />
              Add Another Plate Item
            </button>

            <button
              type="submit"
              disabled={isSubmittingConfirmation}
              className="btn-neon-primary px-6 py-3 rounded-xl font-extrabold text-xs flex items-center gap-2 disabled:opacity-60"
            >
              {isSubmittingConfirmation ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Looking up Verified Nutrition...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Analyze Confirmed Foods</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    );
  }

  const adjustedTotals =
    portionMultiplier === 1
      ? analysis.totals
      : scaleNutrientBreakdown(analysis.totals, portionMultiplier);
  const adjustedWeightGrams = Math.round(analysis.total_weight_grams * portionMultiplier);

  const adjustedAnalysisForCard: FoodAnalysisResult = {
    ...analysis,
    total_weight_grams: adjustedWeightGrams,
    totals: adjustedTotals,
  };

  const macro = adjustedTotals.macronutrients;
  const micro = adjustedTotals.micronutrients;
  const vit = adjustedTotals.vitamins;

  const macroRows = [
    { label: 'Calories', value: formatNutrient(macro.calories_kcal, 'kcal', 0), highlight: true },
    { label: 'Protein', value: formatNutrient(macro.protein_g, 'g', 1), highlight: true },
    { label: 'Carbohydrates', value: formatNutrient(macro.carbs_g, 'g', 1) },
    { label: 'Total Fat', value: formatNutrient(macro.total_fat_g, 'g', 1) },
    { label: 'Saturated Fat', value: formatNutrient(macro.saturated_fat_g, 'g', 1) },
    { label: 'Fibre', value: formatNutrient(macro.fiber_g, 'g', 1) },
    { label: 'Sugar', value: formatNutrient(macro.sugar_g, 'g', 1) },
  ];

  const microRows = [
    { label: 'Calcium', value: formatNutrient(micro.calcium_mg, 'mg', 1) },
    { label: 'Iron', value: formatNutrient(micro.iron_mg, 'mg', 2) },
    { label: 'Magnesium', value: formatNutrient(micro.magnesium_mg, 'mg', 1) },
    { label: 'Potassium', value: formatNutrient(micro.potassium_mg, 'mg', 0) },
    { label: 'Sodium', value: formatNutrient(micro.sodium_mg, 'mg', 0) },
    { label: 'Zinc', value: formatNutrient(micro.zinc_mg, 'mg', 2) },
    { label: 'Phosphorus', value: formatNutrient(micro.phosphorus_mg, 'mg', 0) },
  ];

  const vitaminRows = [
    { label: 'Vitamin A', value: formatNutrient(vit.vitamin_a_mcg, 'mcg', 1) },
    { label: 'Vitamin B1 (Thiamin)', value: formatNutrient(vit.vitamin_b1_mg, 'mg', 2) },
    { label: 'Vitamin B2 (Riboflavin)', value: formatNutrient(vit.vitamin_b2_mg, 'mg', 2) },
    { label: 'Vitamin B3 (Niacin)', value: formatNutrient(vit.vitamin_b3_mg, 'mg', 2) },
    { label: 'Vitamin B6', value: formatNutrient(vit.vitamin_b6_mg, 'mg', 2) },
    { label: 'Vitamin B12', value: formatNutrient(vit.vitamin_b12_mcg, 'mcg', 2) },
    { label: 'Vitamin C', value: formatNutrient(vit.vitamin_c_mg, 'mg', 1) },
    { label: 'Vitamin D', value: formatNutrient(vit.vitamin_d_mcg, 'mcg', 2) },
    { label: 'Vitamin E', value: formatNutrient(vit.vitamin_e_mg, 'mg', 2) },
    { label: 'Vitamin K', value: formatNutrient(vit.vitamin_k_mcg, 'mcg', 1) },
  ];

  const handleSaveClick = async () => {
    await onSaveToTracker(mealType, adjustedWeightGrams, adjustedTotals);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Header Summary + Detected Plate Items */}
      <div className="rounded-3xl glass-panel border border-emerald-500/30 p-6 space-y-5">
        <div className="flex flex-col md:flex-row gap-5 items-start">
          {imagePreview && (
            <img
              src={imagePreview}
              alt={analysis.meal_title}
              className="w-full md:w-44 h-40 object-cover rounded-2xl border border-slate-700 shrink-0"
            />
          )}

          <div className="flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] font-bold">
                AI Confidence: {analysis.overall_confidence}%
              </span>
              {analysis.cooking_methods.map((method) => (
                <span
                  key={method}
                  className="px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-[11px] font-medium"
                >
                  {method}
                </span>
              ))}
              <span className="px-2.5 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-[11px] font-medium flex items-center gap-1">
                <Database className="w-3 h-3" />
                {analysis.nutrition_sources.join(' • ') || 'Verified Reference'}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-white font-heading">
              {analysis.meal_title}
            </h2>

            <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>{analysis.is_estimate_label}</span>
            </p>
          </div>
        </div>

        {/* Plate Breakdown Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-800/80">
          {analysis.item_breakdowns.map((item, idx) => (
            <div
              key={`${item.item_name}-${idx}`}
              className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Utensils className="w-3.5 h-3.5 text-emerald-400" />
                    {item.item_name}
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    {item.portion_label} • ~{Math.round(item.weight_grams * portionMultiplier)} g
                    {item.cooking_method ? ` • ${item.cooking_method}` : ''}
                  </p>
                </div>
                <span className="text-xs font-extrabold text-emerald-400 shrink-0">
                  {item.scaled?.macronutrients.calories_kcal !== null &&
                  item.scaled?.macronutrients.calories_kcal !== undefined
                    ? `${Math.round(item.scaled.macronutrients.calories_kcal * portionMultiplier)} kcal`
                    : 'Not available'}
                </span>
              </div>

              {item.possible_ingredients.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {item.possible_ingredients.slice(0, 6).map((ing) => (
                    <span
                      key={ing}
                      className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[10px]"
                    >
                      {ing}
                    </span>
                  ))}
                </div>
              )}

              <div className="text-[10px] text-slate-500 flex items-center justify-between">
                <span>
                  Matched: {item.matched_food_name || 'No exact database match'}
                </span>
                <span>{item.data_source}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Save to Daily Food Tracker Controls */}
        <div className="p-4 rounded-2xl bg-emerald-950/35 border border-emerald-500/30 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="space-y-1">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Save to Meal
              </span>
              <div className="flex items-center gap-1.5">
                {(['breakfast', 'lunch', 'dinner', 'snacks'] as MealType[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMealType(m)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors ${
                      mealType === m
                        ? 'bg-[#06D6C7] text-[#101629] font-extrabold'
                        : 'bg-[#151F35] text-[#AAB5CC] border border-[#34415E] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Portion Size
              </span>
              <div className="flex items-center gap-1.5">
                {[0.5, 1, 1.5, 2].map((mult) => (
                  <button
                    key={mult}
                    type="button"
                    onClick={() => setPortionMultiplier(mult)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      portionMultiplier === mult
                        ? 'bg-[#8B5CF6] text-white font-extrabold'
                        : 'bg-[#151F35] text-[#AAB5CC] border border-[#34415E] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {mult}×
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSaveClick}
            disabled={isSavingLog}
            className="btn-neon-primary px-6 py-3 rounded-2xl font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {savedBanner ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Saved to {mealType}!</span>
              </>
            ) : isSavingLog ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <BookmarkPlus className="w-4 h-4" />
                <span>Save to Daily Nutrition Tracker</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Prominent Protein Analyzer Card */}
      <ProteinAnalyzerCard
        analysis={adjustedAnalysisForCard}
        todayProteinConsumed={todayProteinConsumed}
        dailyProteinTarget={dailyProteinTarget}
        onUpdateProteinTarget={onUpdateProteinTarget}
      />

      {/* Complete Nutritional Report: Macronutrients, Micronutrients, Vitamins */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Macronutrients */}
        <div className="rounded-3xl glass-panel border border-slate-800 p-6 space-y-4">
          <h3 className="text-base font-extrabold text-white font-heading border-b border-slate-800 pb-3">
            Macronutrients <span className="text-[11px] font-normal text-slate-400">(Estimate)</span>
          </h3>
          <div className="space-y-2.5">
            {macroRows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between text-xs py-1.5 border-b border-slate-800/50 last:border-0"
              >
                <span className="text-slate-300 font-medium">{row.label}</span>
                <span
                  className={
                    row.value === 'Not available'
                      ? 'text-slate-500 italic'
                      : row.highlight
                      ? 'text-emerald-400 font-extrabold'
                      : 'text-white font-bold'
                  }
                >
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Micronutrients */}
        <div className="rounded-3xl glass-panel border border-slate-800 p-6 space-y-4">
          <h3 className="text-base font-extrabold text-white font-heading border-b border-slate-800 pb-3">
            Micronutrients <span className="text-[11px] font-normal text-slate-400">(Minerals)</span>
          </h3>
          <div className="space-y-2.5">
            {microRows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between text-xs py-1.5 border-b border-slate-800/50 last:border-0"
              >
                <span className="text-slate-300 font-medium">{row.label}</span>
                <span
                  className={
                    row.value === 'Not available'
                      ? 'text-slate-500 italic'
                      : 'text-white font-bold'
                  }
                >
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Vitamins */}
        <div className="rounded-3xl glass-panel border border-slate-800 p-6 space-y-4">
          <h3 className="text-base font-extrabold text-white font-heading border-b border-slate-800 pb-3">
            Vitamins <span className="text-[11px] font-normal text-slate-400">(Estimate)</span>
          </h3>
          <div className="space-y-2">
            {vitaminRows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between text-xs py-1 border-b border-slate-800/50 last:border-0"
              >
                <span className="text-slate-300 font-medium">{row.label}</span>
                <span
                  className={
                    row.value === 'Not available'
                      ? 'text-slate-500 italic'
                      : 'text-white font-bold'
                  }
                >
                  {row.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* AI Nutrition Coach */}
      {analysis.coach && (
        <div className="rounded-3xl glass-panel border border-emerald-500/30 p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center">
                <HeartPulse className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  Personalized Guidance
                </span>
                <h3 className="text-xl font-extrabold text-white font-heading">
                  AI Nutrition Coach
                </h3>
              </div>
            </div>
            <p className="text-xs text-slate-300">{analysis.coach.summary_note}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-500/25 space-y-2">
              <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Beneficial Nutrients
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-200 list-disc pl-4">
                {analysis.coach.beneficial_nutrients.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-2xl bg-amber-950/20 border border-amber-500/25 space-y-2">
              <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4" />
                Nutrients to Watch
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-200 list-disc pl-4">
                {analysis.coach.excessive_nutrients.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2">
              <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4" />
                Eat More Of
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-200 list-disc pl-4">
                {analysis.coach.eat_more_of.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2">
              <h4 className="text-xs font-bold text-rose-400 uppercase tracking-wider">
                Consume Less Of
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-200 list-disc pl-4">
                {analysis.coach.consume_less_of.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2">
              <h4 className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                Healthier Alternatives
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-200 list-disc pl-4">
                {analysis.coach.healthier_alternatives.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-950/35 border border-emerald-500/30 space-y-2">
              <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                Complementary Protein Boosters
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-200 list-disc pl-4">
                {analysis.coach.protein_boosters.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 border-t border-slate-800 pt-3">
            {analysis.coach.disclaimer}
          </p>
        </div>
      )}
    </div>
  );
}
