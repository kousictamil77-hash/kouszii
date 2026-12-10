'use client';

import React, { useState, useMemo } from 'react';
import {
  FoodAnalysisResult,
  MealType,
  NutrientBreakdown,
} from '@/lib/types';
import {
  normalizeNutrientBreakdown,
  scaleNutrientBreakdown,
} from '@/lib/nutrition/scaling';
import {
  Dumbbell,
  Droplets,
  CheckCircle2,
  BookmarkPlus,
  Edit3,
  RotateCcw,
  Plus,
  Trash2,
  AlertTriangle,
  Sparkles,
  Loader2,
  X,
  Info,
} from 'lucide-react';

interface ScannedFoodResultsCardProps {
  analysis: FoodAnalysisResult;
  imagePreview?: string | null;
  onConfirmFoods: (
    confirmedFoods: { name: string; weightGrams: number; portionLabel?: string }[]
  ) => Promise<void>;
  onAddToTracker: (
    mealType: MealType,
    adjustedWeightGrams: number,
    adjustedTotals: NutrientBreakdown,
    scanKey: string
  ) => Promise<void>;
  onRescan: () => void;
  onDismiss: () => void;
  isSubmittingConfirmation?: boolean;
  isSavingLog?: boolean;
}

const QUICK_DISH_PRESETS = [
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
  { name: 'Greek Yogurt', weightGrams: 150 },
  { name: 'Grilled Chicken Breast', weightGrams: 150 },
];

function fmtGrams(val: number | null | undefined): string {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 'Not available';
  return `${val.toFixed(1)} g`;
}

export function ScannedFoodResultsCard({
  analysis,
  imagePreview,
  onConfirmFoods,
  onAddToTracker,
  onRescan,
  onDismiss,
  isSubmittingConfirmation = false,
  isSavingLog = false,
}: ScannedFoodResultsCardProps) {
  const [mealType, setMealType] = useState<MealType>('lunch');
  const [portionMultiplier, setPortionMultiplier] = useState<number>(1);
  const [customGramsInput, setCustomGramsInput] = useState<string>('');
  const [editingItemsMode, setEditingItemsMode] = useState(false);
  const [addedScanKeys, setAddedScanKeys] = useState<Record<string, boolean>>({});

  const [confirmRows, setConfirmRows] = useState<{ name: string; weightGrams: number }[]>(
    () =>
      analysis.recognized_items.length > 0
        ? analysis.recognized_items.map((i) => ({
            name: i.name,
            weightGrams: i.estimated_weight_grams || 100,
          }))
        : [{ name: '', weightGrams: 150 }]
  );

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

  const adjustedWeightGrams = Math.max(1, Math.round(baseWeightGrams * effectiveMultiplier));
  const per100g = normalizeNutrientBreakdown(analysis.per_100g_totals);

  const currentScanKey = `${analysis.id}:${adjustedWeightGrams}:${mealType}`;
  const isAlreadyAdded = Boolean(addedScanKeys[currentScanKey]);

  const handleRowChange = (idx: number, field: 'name' | 'weightGrams', val: string | number) => {
    setConfirmRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: val } : r)));
  };

  const handleAddPreset = (preset: { name: string; weightGrams: number }) => {
    setConfirmRows((prev) =>
      prev.length === 1 && !prev[0].name.trim() ? [{ ...preset }] : [...prev, { ...preset }]
    );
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

  const handleSaveClick = async () => {
    if (isSavingLog || isAlreadyAdded) return;
    await onAddToTracker(mealType, adjustedWeightGrams, adjustedTotals, currentScanKey);
    setAddedScanKeys((prev) => ({ ...prev, [currentScanKey]: true }));
  };

  // Uncertain AI recognition or manual edit mode
  if (analysis.status === 'needs_confirmation' || editingItemsMode) {
    return (
      <section
        id="scanned-food-results"
        className="rounded-3xl glass-panel border border-[#06D6C7]/45 p-6 sm:p-8 space-y-5 animate-fadeInUp relative"
      >
        <div className="absolute top-4 right-4 flex items-center gap-2">
          {editingItemsMode && (
            <button
              type="button"
              onClick={() => setEditingItemsMode(false)}
              className="px-3 py-1.5 rounded-xl bg-[#151F35] hover:bg-[#202D49] text-xs font-bold text-[#AAB5CC] border border-[#34415E]"
            >
              Cancel
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close food confirmation"
            className="p-2 rounded-xl bg-[#151F35] hover:bg-[#202D49] text-[#AAB5CC] hover:text-[#F8FAFC] border border-[#34415E]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-5 items-start pr-20">
          {imagePreview && (
            <img
              src={imagePreview}
              alt="Scanned food awaiting confirmation"
              className="w-full sm:w-40 h-32 object-cover rounded-2xl border border-[#34415E] shrink-0"
            />
          )}
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 text-[11px] font-bold">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>
                {editingItemsMode
                  ? 'Correct Food Name & Serving Weight'
                  : 'Confirm Food for Verified Protein & Fat'}
              </span>
            </div>
            <h2 className="text-xl font-extrabold text-[#F8FAFC] font-heading">
              {editingItemsMode ? 'Edit Food & Portion' : 'Confirm Food Item(s)'}
            </h2>
            <p className="text-xs sm:text-sm text-[#AAB5CC]">
              {editingItemsMode
                ? 'Adjust any food name or serving weight (grams) to recalculate verified Protein & Fat from USDA / IFCT.'
                : analysis.clarification_question ||
                  'To avoid inventing nutrition values, confirm the food name and serving size below.'}
            </p>
          </div>
        </div>

        <div className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#AAB5CC] block">
            Quick Add Food:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_DISH_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => handleAddPreset(preset)}
                className="px-3 py-1.5 rounded-xl bg-[#151F35] hover:bg-[#202D49] border border-[#34415E] hover:border-[#06D6C7]/55 text-xs font-semibold text-[#F8FAFC]"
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
                placeholder="e.g., 2 Boiled Eggs, Paneer Curry, Chicken Breast..."
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] focus:border-[#06D6C7] text-[#F8FAFC] text-xs focus:outline-none"
              />
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={5}
                  max={3000}
                  value={row.weightGrams}
                  onChange={(e) => handleRowChange(idx, 'weightGrams', Number(e.target.value))}
                  className="w-28 px-3 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-[#F8FAFC] text-xs"
                />
                <span className="text-xs text-[#AAB5CC]">g</span>
                {confirmRows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setConfirmRows((p) => p.filter((_, i) => i !== idx))}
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
              onClick={() => setConfirmRows((p) => [...p, { name: '', weightGrams: 100 }])}
              className="px-3.5 py-2 rounded-xl bg-[#151F35] hover:bg-[#202D49] text-[#F8FAFC] text-xs font-semibold border border-[#34415E] inline-flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5 text-[#06D6C7]" />
              Add Item
            </button>

            <button
              type="submit"
              disabled={isSubmittingConfirmation}
              className="btn-neon-primary px-6 py-3 rounded-xl font-extrabold text-xs inline-flex items-center gap-2 disabled:opacity-60"
            >
              {isSubmittingConfirmation ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Calculating...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Calculate Protein &amp; Fat</span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>
    );
  }

  const proteinServing = adjustedTotals.macronutrients.protein_g;
  const proteinPer100g = per100g.macronutrients.protein_g;
  const fatServing = adjustedTotals.macronutrients.total_fat_g;
  const fatPer100g = per100g.macronutrients.total_fat_g;

  return (
    <section
      id="scanned-food-results"
      className="rounded-3xl glass-panel border border-[#06D6C7]/45 p-6 sm:p-8 space-y-6 animate-fadeInUp"
    >
      {/* Top Row: Image + Food Name + Quick Actions */}
      <div className="flex flex-col md:flex-row gap-6 items-start">
        {imagePreview && (
          <img
            src={imagePreview}
            alt={analysis.meal_title}
            className="w-full md:w-52 h-44 object-cover rounded-2xl border border-[#34415E] shadow-lg shrink-0"
          />
        )}

        <div className="flex-1 space-y-3 w-full">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="px-3 py-1 rounded-full bg-[#06D6C7]/15 border border-[#06D6C7]/40 text-[#06D6C7] text-[11px] font-extrabold uppercase tracking-wider">
              Section 2 • Scanned Food Results (Estimate)
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEditingItemsMode(true)}
                className="px-3 py-1.5 rounded-xl bg-[#151F35] hover:bg-[#202D49] border border-[#34415E] text-xs font-bold text-[#06D6C7] inline-flex items-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Edit Food / Weight</span>
              </button>
              <button
                type="button"
                onClick={onRescan}
                className="px-3 py-1.5 rounded-xl bg-[#151F35] hover:bg-[#202D49] border border-[#34415E] text-xs font-bold text-[#AAB5CC] hover:text-[#F8FAFC] inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Rescan</span>
              </button>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#AAB5CC]">Food Identified</p>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] font-heading">
              {analysis.meal_title}
            </h2>
            <p className="text-xs text-[#AAB5CC] mt-1">
              Estimated Serving: <strong className="text-[#F8FAFC]">{adjustedWeightGrams} g</strong> •{' '}
              Source: {analysis.nutrition_sources.join(' / ') || 'USDA / IFCT Reference'}
            </p>
          </div>

          {/* ONLY Protein & Fat Result Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            {/* PROTEIN CARD */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-[#06D6C7]/18 via-[#151F35] to-[#101629] border border-[#06D6C7]/50 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#06D6C7] flex items-center gap-1.5">
                  <Dumbbell className="w-4 h-4" />
                  Protein
                </span>
                <span className="text-[11px] text-[#AAB5CC]">Serving Estimate</span>
              </div>
              <div className="text-3xl sm:text-4xl font-black text-[#F8FAFC] font-heading">
                {fmtGrams(proteinServing)}
              </div>
              <div className="flex items-center justify-between text-xs text-[#AAB5CC] pt-1 border-t border-[#34415E]/60">
                <span>Protein / 100 g:</span>
                <strong className="text-[#06D6C7]">{fmtGrams(proteinPer100g)}</strong>
              </div>
            </div>

            {/* FAT CARD */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-[#FF6685]/16 via-[#151F35] to-[#101629] border border-[#FF6685]/45 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#FF6685] flex items-center gap-1.5">
                  <Droplets className="w-4 h-4" />
                  Total Fat
                </span>
                <span className="text-[11px] text-[#AAB5CC]">Serving Estimate</span>
              </div>
              <div className="text-3xl sm:text-4xl font-black text-[#F8FAFC] font-heading">
                {fmtGrams(fatServing)}
              </div>
              <div className="flex items-center justify-between text-xs text-[#AAB5CC] pt-1 border-t border-[#34415E]/60">
                <span>Fat / 100 g:</span>
                <strong className="text-[#FF6685]">{fmtGrams(fatPer100g)}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Serving Size Adjuster + Add to Daily Tracker */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[#101629]/85 border border-[#34415E] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="space-y-1">
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#AAB5CC]">
              Meal Type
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
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#AAB5CC]">
              Adjust Serving Size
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

        <button
          type="button"
          onClick={handleSaveClick}
          disabled={isSavingLog || isAlreadyAdded}
          className={`px-6 py-3.5 rounded-2xl font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 transition-all ${
            isAlreadyAdded
              ? 'bg-[#A3E635]/20 border border-[#A3E635]/50 text-[#A3E635] cursor-default'
              : 'btn-neon-primary disabled:opacity-60'
          }`}
        >
          {isAlreadyAdded ? (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>Added to Daily Tracker</span>
            </>
          ) : isSavingLog ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Saving...</span>
            </>
          ) : (
            <>
              <BookmarkPlus className="w-4 h-4" />
              <span>Add to Daily Tracker</span>
            </>
          )}
        </button>
      </div>

      <p className="text-[11px] text-[#AAB5CC] flex items-center gap-1.5">
        <Info className="w-3.5 h-3.5 text-[#06D6C7] shrink-0" />
        <span>
          Protein and fat values are estimates combining Gemini AI recognition with verified USDA
          FoodData Central / IFCT reference tables.
        </span>
      </p>
    </section>
  );
}
