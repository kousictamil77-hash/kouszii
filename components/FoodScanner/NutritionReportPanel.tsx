'use client';

import React, { useState, useMemo } from 'react';
import {
  DietaryPreference,
  DailyNutritionSummary,
  FoodAnalysisResult,
  MealType,
  NutrientBreakdown,
  PersonalizedDailyTargets,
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
  Edit3,
  RotateCcw,
  Pill,
  HelpCircle,
} from 'lucide-react';
import {
  normalizeNutrientBreakdown,
  scaleNutrientBreakdown,
} from '@/lib/nutrition/scaling';
import { buildNutritionCoachRecommendations } from '@/lib/nutrition/coach';

interface NutritionReportPanelProps {
  analysis: FoodAnalysisResult;
  imagePreview?: string | null;
  todaySummary: DailyNutritionSummary;
  personalizedTargets: PersonalizedDailyTargets;
  dietaryPreference?: DietaryPreference;
  onUpdateProteinTarget: (newTarget: number) => void;
  onConfirmFoods: (
    confirmedFoods: { name: string; weightGrams: number; portionLabel?: string }[]
  ) => Promise<void>;
  onSaveToTracker: (
    mealType: MealType,
    adjustedWeightGrams: number,
    adjustedTotals: NutrientBreakdown
  ) => Promise<void>;
  onRescan?: () => void;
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
  todaySummary,
  personalizedTargets,
  dietaryPreference = 'balanced',
  onUpdateProteinTarget,
  onConfirmFoods,
  onSaveToTracker,
  onRescan,
  onDismiss,
  isSubmittingConfirmation = false,
  isSavingLog = false,
}: NutritionReportPanelProps) {
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [portionMultiplier, setPortionMultiplier] = useState<number>(1);
  const [customGramsInput, setCustomGramsInput] = useState<string>('');
  const [savedBanner, setSavedBanner] = useState(false);
  const [editingItemsMode, setEditingItemsMode] = useState(false);

  // Editable items state (used both in low-confidence confirmation and post-scan correction)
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
    { name: 'Greek Yogurt', weightGrams: 150 },
    { name: 'Oatmeal', weightGrams: 200 },
  ];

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
    setEditingItemsMode(false);
  };

  // Compute live scaled breakdown & context-aware AI recommendations before any early return
  const baseWeightGrams = analysis.total_weight_grams > 0 ? analysis.total_weight_grams : 100;
  const effectiveMultiplier =
    customGramsInput.trim() && Number(customGramsInput) > 0
      ? Number(customGramsInput) / baseWeightGrams
      : portionMultiplier;

  const adjustedTotals = useMemo(() => {
    const normalized = normalizeNutrientBreakdown(analysis.totals);
    return effectiveMultiplier === 1
      ? normalized
      : scaleNutrientBreakdown(normalized, effectiveMultiplier);
  }, [analysis.totals, effectiveMultiplier]);

  const adjustedWeightGrams = Math.round(baseWeightGrams * effectiveMultiplier);

  const liveCoach = useMemo(() => {
    if (analysis.status !== 'analyzed') return null;
    return buildNutritionCoachRecommendations(
      analysis.meal_title,
      adjustedTotals,
      analysis.item_breakdowns,
      {
        fitnessGoal: personalizedTargets.fitness_goal,
        dietaryPreference,
        dailyCalorieTarget: personalizedTargets.daily_calorie_target,
        dailyProteinTarget: personalizedTargets.daily_protein_target_g,
        dailyCarbsTarget: personalizedTargets.daily_carbs_target_g,
        dailyFatTarget: personalizedTargets.daily_fat_target_g,
        consumedCaloriesToday: todaySummary.calories_kcal,
        consumedProteinToday: todaySummary.protein_g,
        consumedCarbsToday: todaySummary.carbs_g,
        consumedFatToday: todaySummary.total_fat_g,
      }
    );
  }, [analysis.status, analysis.meal_title, analysis.item_breakdowns, adjustedTotals, personalizedTargets, dietaryPreference, todaySummary]);

  // Low-confidence OR post-scan editing mode
  if (analysis.status === 'needs_confirmation' || editingItemsMode) {
    return (
      <div className="rounded-3xl glass-panel border border-[#06D6C7]/45 p-6 sm:p-8 space-y-5 animate-fadeInUp relative">
        <div className="absolute top-4 right-4 flex items-center gap-2">
          {editingItemsMode && (
            <button
              type="button"
              onClick={() => setEditingItemsMode(false)}
              className="px-3 py-1.5 rounded-xl bg-[#151F35] hover:bg-[#202D49] text-xs font-bold text-[#AAB5CC] hover:text-[#F8FAFC] border border-[#34415E]"
            >
              Back to Report
            </button>
          )}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Close food confirmation panel"
              className="p-2 rounded-xl bg-[#151F35] hover:bg-[#202D49] text-[#AAB5CC] hover:text-[#F8FAFC] border border-[#34415E] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-col md:flex-row gap-5 items-start pr-24">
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
                {editingItemsMode
                  ? 'Correct Recognized Food Names & Portion Weights'
                  : `Confirm Plate Items (${analysis.overall_confidence > 0 ? `${analysis.overall_confidence}% Confidence` : 'Verified DB Lookup'})`}
              </span>
              <h3 className="text-xl font-extrabold text-[#F8FAFC] font-heading">
                {editingItemsMode ? 'Edit Plate Items & Grams' : 'Confirm Your Food Item(s)'}
              </h3>
              <p className="text-xs sm:text-sm text-[#AAB5CC]">
                {editingItemsMode
                  ? 'Adjust food names, add missed items, or enter accurate serving weights (g) to recalculate verified nutrition.'
                  : analysis.clarification_question ||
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
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-[#F8FAFC] text-xs focus:outline-none focus:border-[#06D6C7]"
              />
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={10}
                  max={3000}
                  value={row.weightGrams}
                  onChange={(e) => handleRowChange(idx, 'weightGrams', Number(e.target.value))}
                  className="w-28 px-3 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-[#F8FAFC] text-xs focus:outline-none focus:border-[#06D6C7]"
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
                  <span>Calculating Verified Nutrition...</span>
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

  const normalizedPer100g = normalizeNutrientBreakdown(analysis.per_100g_totals);

  const adjustedAnalysisForCard: FoodAnalysisResult = {
    ...analysis,
    total_weight_grams: adjustedWeightGrams,
    totals: adjustedTotals,
    per_100g_totals: normalizedPer100g,
  };

  const macro = adjustedTotals.macronutrients;
  const micro = adjustedTotals.micronutrients;
  const vit = adjustedTotals.vitamins;
  const other = adjustedTotals.other_nutrients;

  const proteinDailyPct =
    macro.protein_g !== null && personalizedTargets.daily_protein_target_g > 0
      ? `${((macro.protein_g / personalizedTargets.daily_protein_target_g) * 100).toFixed(1)}%`
      : 'Not available';

  const calorieRows = [
    { label: 'Total Calories', value: formatNutrient(macro.calories_kcal, 'kcal', 0), highlight: true },
    {
      label: 'Calories per 100 g',
      value: formatNutrient(normalizedPer100g.macronutrients.calories_kcal, 'kcal', 0),
    },
    { label: 'Calories per Serving', value: formatNutrient(macro.calories_kcal, 'kcal', 0) },
  ];

  const proteinRows = [
    { label: 'Total Protein', value: formatNutrient(macro.protein_g, 'g', 1), highlight: true },
    {
      label: 'Protein per 100 g',
      value: formatNutrient(normalizedPer100g.macronutrients.protein_g, 'g', 1),
    },
    { label: '% of Daily Protein Target', value: proteinDailyPct, highlight: true },
  ];

  const carbRows = [
    { label: 'Total Carbohydrates', value: formatNutrient(macro.carbs_g, 'g', 1) },
    { label: 'Dietary Fibre', value: formatNutrient(macro.fiber_g, 'g', 1) },
    { label: 'Total Sugar', value: formatNutrient(macro.sugar_g, 'g', 1) },
    { label: 'Added Sugar', value: formatNutrient(macro.added_sugar_g, 'g', 1) },
    { label: 'Net Carbohydrates', value: formatNutrient(macro.net_carbs_g, 'g', 1) },
  ];

  const fatRows = [
    { label: 'Total Fat', value: formatNutrient(macro.total_fat_g, 'g', 1) },
    { label: 'Saturated Fat', value: formatNutrient(macro.saturated_fat_g, 'g', 1) },
    { label: 'Trans Fat', value: formatNutrient(macro.trans_fat_g, 'g', 2) },
    { label: 'Monounsaturated Fat', value: formatNutrient(macro.monounsaturated_fat_g, 'g', 1) },
    { label: 'Polyunsaturated Fat', value: formatNutrient(macro.polyunsaturated_fat_g, 'g', 1) },
  ];

  const otherNutrientRows = [
    { label: 'Cholesterol', value: formatNutrient(other?.cholesterol_mg, 'mg', 0) },
    { label: 'Omega-3 Fatty Acids', value: formatNutrient(other?.omega_3_g, 'g', 2) },
    { label: 'Omega-6 Fatty Acids', value: formatNutrient(other?.omega_6_g, 'g', 2) },
  ];

  const microRows = [
    { label: 'Calcium', value: formatNutrient(micro.calcium_mg, 'mg', 1) },
    { label: 'Iron', value: formatNutrient(micro.iron_mg, 'mg', 2) },
    { label: 'Magnesium', value: formatNutrient(micro.magnesium_mg, 'mg', 1) },
    { label: 'Potassium', value: formatNutrient(micro.potassium_mg, 'mg', 0) },
    { label: 'Sodium', value: formatNutrient(micro.sodium_mg, 'mg', 0) },
    { label: 'Zinc', value: formatNutrient(micro.zinc_mg, 'mg', 2) },
    { label: 'Phosphorus', value: formatNutrient(micro.phosphorus_mg, 'mg', 0) },
    { label: 'Selenium', value: formatNutrient(micro.selenium_mcg, 'µg', 1) },
    { label: 'Copper', value: formatNutrient(micro.copper_mg, 'mg', 2) },
    { label: 'Manganese', value: formatNutrient(micro.manganese_mg, 'mg', 2) },
  ];

  const vitaminRows = [
    { label: 'Vitamin A', value: formatNutrient(vit.vitamin_a_mcg, 'µg', 1) },
    { label: 'Vitamin B1 (Thiamin)', value: formatNutrient(vit.vitamin_b1_mg, 'mg', 2) },
    { label: 'Vitamin B2 (Riboflavin)', value: formatNutrient(vit.vitamin_b2_mg, 'mg', 2) },
    { label: 'Vitamin B3 (Niacin)', value: formatNutrient(vit.vitamin_b3_mg, 'mg', 2) },
    { label: 'Vitamin B5 (Pantothenic)', value: formatNutrient(vit.vitamin_b5_mg, 'mg', 2) },
    { label: 'Vitamin B6', value: formatNutrient(vit.vitamin_b6_mg, 'mg', 2) },
    { label: 'Vitamin B9 (Folate)', value: formatNutrient(vit.vitamin_b9_mcg, 'µg', 0) },
    { label: 'Vitamin B12', value: formatNutrient(vit.vitamin_b12_mcg, 'µg', 2) },
    { label: 'Vitamin C', value: formatNutrient(vit.vitamin_c_mg, 'mg', 1) },
    { label: 'Vitamin D', value: formatNutrient(vit.vitamin_d_mcg, 'µg', 2) },
    { label: 'Vitamin E', value: formatNutrient(vit.vitamin_e_mg, 'mg', 2) },
    { label: 'Vitamin K', value: formatNutrient(vit.vitamin_k_mcg, 'µg', 1) },
  ];

  const handleSaveClick = async () => {
    await onSaveToTracker(mealType, adjustedWeightGrams, adjustedTotals);
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 4000);
  };

  return (
    <div className="space-y-6">
      {/* SECTION 2: Scanned Food Information */}
      <section
        id="scanned-food-info"
        className="rounded-3xl glass-panel border border-emerald-500/35 p-6 sm:p-7 space-y-5"
      >
        <div className="flex flex-col md:flex-row gap-5 items-start">
          {imagePreview && (
            <img
              src={imagePreview}
              alt={analysis.meal_title}
              className="w-full md:w-44 h-40 object-cover rounded-2xl border border-slate-700 shrink-0"
            />
          )}

          <div className="flex-1 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-[#06D6C7]/15 border border-[#06D6C7]/40 text-[#06D6C7] text-[10px] font-extrabold uppercase tracking-wider">
                  Section 2 • Scanned Food Info
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] font-bold">
                  Confidence: {analysis.overall_confidence}%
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

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingItemsMode(true)}
                  className="px-3 py-1.5 rounded-xl bg-[#151F35] hover:bg-[#202D49] border border-[#34415E] hover:border-[#06D6C7]/50 text-xs font-bold text-[#06D6C7] inline-flex items-center gap-1.5"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Correct Food / Weight</span>
                </button>
                {onRescan && (
                  <button
                    type="button"
                    onClick={onRescan}
                    className="px-3 py-1.5 rounded-xl bg-[#151F35] hover:bg-[#202D49] border border-[#34415E] text-xs font-bold text-[#AAB5CC] hover:text-[#F8FAFC] inline-flex items-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Rescan</span>
                  </button>
                )}
              </div>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-white font-heading">
              {analysis.meal_title}
            </h2>

            <p className="text-[11px] text-slate-400 flex items-center gap-1.5">
              <Info className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>
                {analysis.is_estimate_label} Photographs cannot precisely reveal hidden oil, butter,
                or added salt—edit portion grams below for exact tracking.
              </span>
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
                    {item.portion_label} • ~{Math.round(item.weight_grams * effectiveMultiplier)} g
                    {item.cooking_method ? ` • ${item.cooking_method}` : ''}
                  </p>
                </div>
                <span className="text-xs font-extrabold text-emerald-400 shrink-0">
                  {item.scaled?.macronutrients.calories_kcal !== null &&
                  item.scaled?.macronutrients.calories_kcal !== undefined
                    ? `${Math.round(item.scaled.macronutrients.calories_kcal * effectiveMultiplier)} kcal`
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
                <span>Matched: {item.matched_food_name || 'No exact database match'}</span>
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
                Portion Multiplier or Exact Grams
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {[0.5, 1, 1.5, 2].map((mult) => (
                  <button
                    key={mult}
                    type="button"
                    onClick={() => {
                      setPortionMultiplier(mult);
                      setCustomGramsInput('');
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      !customGramsInput && portionMultiplier === mult
                        ? 'bg-[#8B5CF6] text-white font-extrabold'
                        : 'bg-[#151F35] text-[#AAB5CC] border border-[#34415E] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {mult}×
                  </button>
                ))}
                <div className="flex items-center gap-1 ml-1">
                  <input
                    type="number"
                    min={5}
                    max={5000}
                    placeholder={`${baseWeightGrams} g`}
                    value={customGramsInput}
                    onChange={(e) => setCustomGramsInput(e.target.value)}
                    className="w-20 px-2.5 py-1.5 rounded-lg bg-[#151F35] border border-[#34415E] focus:border-[#06D6C7] text-xs text-[#F8FAFC] focus:outline-none"
                  />
                  <span className="text-[11px] text-[#AAB5CC]">g</span>
                </div>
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
      </section>

      {/* Prominent Protein & Calorie Analyzer Card */}
      <ProteinAnalyzerCard
        analysis={adjustedAnalysisForCard}
        todayProteinConsumed={todaySummary.protein_g}
        dailyProteinTarget={personalizedTargets.daily_protein_target_g}
        onUpdateProteinTarget={onUpdateProteinTarget}
      />

      {/* SECTION 3: Complete Nutrition Report */}
      <section
        id="complete-nutrition-report"
        className="rounded-3xl glass-panel border border-[#34415E] p-6 sm:p-7 space-y-5"
      >
        <div className="border-b border-[#34415E]/80 pb-3">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#06D6C7]">
            Section 3 • Complete Nutrition Report ({adjustedWeightGrams} g Estimated)
          </span>
          <h3 className="text-xl font-extrabold text-[#F8FAFC] font-heading">
            Calories, Protein, Carbohydrates, Fats &amp; Other Nutrients
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { title: 'Calories', rows: calorieRows, accent: 'text-[#A3E635]' },
            { title: 'Protein', rows: proteinRows, accent: 'text-[#06D6C7]' },
            { title: 'Carbohydrates', rows: carbRows, accent: 'text-[#8B5CF6]' },
            { title: 'Fats', rows: fatRows, accent: 'text-[#FF6685]' },
            { title: 'Other Nutrients', rows: otherNutrientRows, accent: 'text-amber-300' },
          ].map((group) => (
            <div
              key={group.title}
              className="rounded-2xl bg-[#151F35]/85 border border-[#34415E] p-4 space-y-2.5"
            >
              <h4 className={`text-xs font-extrabold uppercase tracking-wider border-b border-[#34415E]/70 pb-2 ${group.accent}`}>
                {group.title}
              </h4>
              <div className="space-y-2">
                {group.rows.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between gap-2 text-xs py-1 border-b border-[#34415E]/35 last:border-0"
                  >
                    <span className="text-[#AAB5CC]">{row.label}</span>
                    <span
                      className={
                        row.value === 'Not available'
                          ? 'text-slate-500 italic text-[11px] text-right'
                          : 'highlight' in row && row.highlight
                          ? `${group.accent} font-extrabold text-right`
                          : 'text-[#F8FAFC] font-bold text-right'
                      }
                    >
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 6: Vitamins and Minerals (All 12 Vitamins + All 10 Minerals for This Meal) */}
      <section
        id="vitamins-and-minerals"
        className="rounded-3xl glass-panel border border-[#34415E] p-6 sm:p-7 space-y-5"
      >
        <div className="border-b border-[#34415E]/80 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#06D6C7]">
              Section 6 • Scanned Meal Micronutrient Profile
            </span>
            <h3 className="text-xl font-extrabold text-[#F8FAFC] font-heading flex items-center gap-2">
              <Pill className="w-5 h-5 text-[#06D6C7]" />
              Vitamins (A–K) &amp; Essential Minerals
            </h3>
          </div>
          <span className="text-[11px] text-[#AAB5CC]">
            Exact units (mg / µg) • Never invented when unavailable
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* 12 Vitamins */}
          <div className="rounded-2xl bg-[#151F35]/85 border border-[#34415E] p-5 space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#8B5CF6] border-b border-[#34415E]/70 pb-2">
              All 12 Vitamins
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2 text-xs">
              {vitaminRows.map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between py-1 border-b border-[#34415E]/35"
                >
                  <span className="text-[#AAB5CC]">{row.label}</span>
                  <span
                    className={
                      row.value === 'Not available'
                        ? 'text-slate-500 italic text-[11px]'
                        : 'text-[#F8FAFC] font-bold'
                    }
                  >
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 10 Minerals */}
          <div className="rounded-2xl bg-[#151F35]/85 border border-[#34415E] p-5 space-y-3">
            <h4 className="text-xs font-extrabold uppercase tracking-wider text-[#06D6C7] border-b border-[#34415E]/70 pb-2">
              All 10 Minerals
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2 text-xs">
              {microRows.map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between py-1 border-b border-[#34415E]/35"
                >
                  <span className="text-[#AAB5CC]">{row.label}</span>
                  <span
                    className={
                      row.value === 'Not available'
                        ? 'text-slate-500 italic text-[11px]'
                        : 'text-[#F8FAFC] font-bold'
                    }
                  >
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 7: AI Nutrition Recommendations */}
      {liveCoach && (
        <section
          id="ai-nutrition-recommendations"
          className="rounded-3xl glass-panel border border-emerald-500/30 p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center">
                <HeartPulse className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
                  Section 7 • Personalized AI Nutrition Coach ({personalizedTargets.goal_label})
                </span>
                <h3 className="text-xl font-extrabold text-white font-heading">
                  AI Nutrition Recommendations
                </h3>
              </div>
            </div>
            <p className="text-xs text-slate-300">{liveCoach.summary_note}</p>
          </div>

          {/* 7-Point Meal Evaluation Q&A */}
          {liveCoach.qa && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { q: 'High in protein?', a: liveCoach.qa.is_high_protein },
                { q: 'Calories contained?', a: liveCoach.qa.calories_summary },
                { q: 'Sugar content?', a: liveCoach.qa.sugar_summary },
                { q: 'High in carbohydrates?', a: liveCoach.qa.is_high_carbs },
                { q: 'Fat content?', a: liveCoach.qa.fat_summary },
                { q: 'Vitamins & minerals?', a: liveCoach.qa.vitamins_minerals_summary },
                { q: `Suitable for ${personalizedTargets.goal_label}?`, a: liveCoach.qa.goal_suitability },
              ].map((qa) => (
                <div
                  key={qa.q}
                  className="p-3.5 rounded-2xl bg-[#101629]/85 border border-[#34415E] space-y-1"
                >
                  <div className="text-[11px] font-extrabold text-[#06D6C7] flex items-center gap-1.5">
                    <HelpCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{qa.q}</span>
                  </div>
                  <p className="text-xs text-[#F8FAFC] leading-relaxed">{qa.a}</p>
                </div>
              ))}
            </div>
          )}

          {/* Actionable Goal & Remaining-Based Recommendations */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-500/25 space-y-2">
              <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                Beneficial Nutrients
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-200 list-disc pl-4">
                {liveCoach.beneficial_nutrients.map((item, i) => (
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
                {liveCoach.excessive_nutrients.map((item, i) => (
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
                {liveCoach.eat_more_of.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2">
              <h4 className="text-xs font-bold text-rose-400 uppercase tracking-wider">
                Consume Less Of
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-200 list-disc pl-4">
                {liveCoach.consume_less_of.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-2">
              <h4 className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                Healthier Alternatives
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-200 list-disc pl-4">
                {liveCoach.healthier_alternatives.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-950/35 border border-emerald-500/30 space-y-2">
              <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider">
                Reach Remaining Daily Targets
              </h4>
              <ul className="space-y-1.5 text-xs text-slate-200 list-disc pl-4">
                {liveCoach.protein_boosters.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
                {liveCoach.calorie_suggestions?.map((item, i) => (
                  <li key={`cal-${i}`}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          <p className="text-[11px] text-slate-400 border-t border-slate-800 pt-3">
            {liveCoach.disclaimer}
          </p>
        </section>
      )}
    </div>
  );
}
