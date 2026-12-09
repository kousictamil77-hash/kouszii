import {
  Macronutrients,
  Micronutrients,
  NutrientBreakdown,
  Vitamins,
} from '@/lib/types';

export function createEmptyNutrientBreakdown(): NutrientBreakdown {
  return {
    macronutrients: {
      calories_kcal: null,
      protein_g: null,
      carbs_g: null,
      total_fat_g: null,
      saturated_fat_g: null,
      fiber_g: null,
      sugar_g: null,
    },
    micronutrients: {
      calcium_mg: null,
      iron_mg: null,
      magnesium_mg: null,
      potassium_mg: null,
      sodium_mg: null,
      zinc_mg: null,
      phosphorus_mg: null,
    },
    vitamins: {
      vitamin_a_mcg: null,
      vitamin_b1_mg: null,
      vitamin_b2_mg: null,
      vitamin_b3_mg: null,
      vitamin_b6_mg: null,
      vitamin_b12_mcg: null,
      vitamin_c_mg: null,
      vitamin_d_mcg: null,
      vitamin_e_mg: null,
      vitamin_k_mcg: null,
    },
  };
}

function roundValue(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

function scaleRecord<T extends object>(
  record: T,
  multiplier: number,
  decimals: number
): T {
  const result: Record<string, number | null> = {};
  for (const [key, val] of Object.entries(record as Record<string, number | null>)) {
    result[key] = typeof val === 'number' && Number.isFinite(val)
      ? roundValue(val * multiplier, decimals)
      : null;
  }
  return result as T;
}

function sumRecords<T extends object>(
  records: T[],
  decimals: number
): T {
  const keys = Object.keys(records[0] || {});
  const result: Record<string, number | null> = {};

  for (const key of keys) {
    let hasValue = false;
    let total = 0;
    for (const rec of records) {
      const val = (rec as Record<string, number | null>)[key];
      if (typeof val === 'number' && Number.isFinite(val)) {
        total += val;
        hasValue = true;
      }
    }
    result[key] = hasValue ? roundValue(total, decimals) : null;
  }

  return result as T;
}

export function scaleNutrientBreakdown(
  breakdown: NutrientBreakdown,
  multiplier: number
): NutrientBreakdown {
  const safeMultiplier = Number.isFinite(multiplier) && multiplier >= 0 ? multiplier : 1;
  return {
    macronutrients: scaleRecord<Macronutrients>(breakdown.macronutrients, safeMultiplier, 2),
    micronutrients: scaleRecord<Micronutrients>(breakdown.micronutrients, safeMultiplier, 2),
    vitamins: scaleRecord<Vitamins>(breakdown.vitamins, safeMultiplier, 2),
  };
}

export function sumNutrientBreakdowns(
  breakdowns: (NutrientBreakdown | null | undefined)[]
): NutrientBreakdown {
  const valid = breakdowns.filter((b): b is NutrientBreakdown => Boolean(b));
  if (valid.length === 0) {
    return createEmptyNutrientBreakdown();
  }

  return {
    macronutrients: sumRecords<Macronutrients>(
      valid.map((v) => v.macronutrients),
      2
    ),
    micronutrients: sumRecords<Micronutrients>(
      valid.map((v) => v.micronutrients),
      2
    ),
    vitamins: sumRecords<Vitamins>(
      valid.map((v) => v.vitamins),
      2
    ),
  };
}

export function computePer100gBreakdown(
  totals: NutrientBreakdown,
  totalWeightGrams: number
): NutrientBreakdown {
  if (!Number.isFinite(totalWeightGrams) || totalWeightGrams <= 0) {
    return createEmptyNutrientBreakdown();
  }
  return scaleNutrientBreakdown(totals, 100 / totalWeightGrams);
}
