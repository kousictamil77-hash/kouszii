import {
  Macronutrients,
  Micronutrients,
  NutrientBreakdown,
  OtherNutrients,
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
      trans_fat_g: null,
      monounsaturated_fat_g: null,
      polyunsaturated_fat_g: null,
      fiber_g: null,
      sugar_g: null,
      added_sugar_g: null,
      net_carbs_g: null,
    },
    micronutrients: {
      calcium_mg: null,
      iron_mg: null,
      magnesium_mg: null,
      potassium_mg: null,
      sodium_mg: null,
      zinc_mg: null,
      phosphorus_mg: null,
      selenium_mcg: null,
      copper_mg: null,
      manganese_mg: null,
    },
    vitamins: {
      vitamin_a_mcg: null,
      vitamin_b1_mg: null,
      vitamin_b2_mg: null,
      vitamin_b3_mg: null,
      vitamin_b5_mg: null,
      vitamin_b6_mg: null,
      vitamin_b9_mcg: null,
      vitamin_b12_mcg: null,
      vitamin_c_mg: null,
      vitamin_d_mcg: null,
      vitamin_e_mg: null,
      vitamin_k_mcg: null,
    },
    other_nutrients: {
      cholesterol_mg: null,
      omega_3_g: null,
      omega_6_g: null,
    },
  };
}

function roundValue(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export function normalizeNutrientBreakdown(
  raw?: Partial<NutrientBreakdown> | null
): NutrientBreakdown {
  const empty = createEmptyNutrientBreakdown();
  if (!raw) return empty;

  const macros: Macronutrients = {
    ...empty.macronutrients,
    ...(raw.macronutrients || {}),
  };

  // Derive net carbohydrates strictly from measured total carbs and fiber (never invent)
  if (
    macros.net_carbs_g === null ||
    macros.net_carbs_g === undefined
  ) {
    if (
      typeof macros.carbs_g === 'number' &&
      Number.isFinite(macros.carbs_g) &&
      typeof macros.fiber_g === 'number' &&
      Number.isFinite(macros.fiber_g)
    ) {
      macros.net_carbs_g = Math.max(0, roundValue(macros.carbs_g - macros.fiber_g, 1));
    } else {
      macros.net_carbs_g = null;
    }
  }

  return {
    macronutrients: macros,
    micronutrients: {
      ...empty.micronutrients,
      ...(raw.micronutrients || {}),
    },
    vitamins: {
      ...empty.vitamins,
      ...(raw.vitamins || {}),
    },
    other_nutrients: {
      ...empty.other_nutrients!,
      ...(raw.other_nutrients || {}),
    },
  };
}

function scaleRecord<T extends object>(
  template: T,
  record: Partial<T> | undefined,
  multiplier: number,
  decimals: number
): T {
  const result: Record<string, number | null> = {};
  const source = (record || {}) as Record<string, number | null | undefined>;
  for (const key of Object.keys(template)) {
    const val = source[key];
    result[key] =
      typeof val === 'number' && Number.isFinite(val)
        ? roundValue(val * multiplier, decimals)
        : null;
  }
  return result as T;
}

function sumRecords<T extends object>(
  template: T,
  records: (Partial<T> | undefined)[],
  decimals: number
): T {
  const result: Record<string, number | null> = {};
  for (const key of Object.keys(template)) {
    let hasValue = false;
    let total = 0;
    for (const rec of records) {
      const val = (rec as Record<string, number | null | undefined> | undefined)?.[key];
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
  const normalized = normalizeNutrientBreakdown(breakdown);
  const template = createEmptyNutrientBreakdown();
  const safeMultiplier = Number.isFinite(multiplier) && multiplier >= 0 ? multiplier : 1;

  const scaledMacros = scaleRecord<Macronutrients>(
    template.macronutrients,
    normalized.macronutrients,
    safeMultiplier,
    2
  );
  if (
    typeof scaledMacros.carbs_g === 'number' &&
    typeof scaledMacros.fiber_g === 'number'
  ) {
    scaledMacros.net_carbs_g = Math.max(
      0,
      roundValue(scaledMacros.carbs_g - scaledMacros.fiber_g, 1)
    );
  }

  return {
    macronutrients: scaledMacros,
    micronutrients: scaleRecord<Micronutrients>(
      template.micronutrients,
      normalized.micronutrients,
      safeMultiplier,
      2
    ),
    vitamins: scaleRecord<Vitamins>(
      template.vitamins,
      normalized.vitamins,
      safeMultiplier,
      2
    ),
    other_nutrients: scaleRecord<OtherNutrients>(
      template.other_nutrients!,
      normalized.other_nutrients,
      safeMultiplier,
      2
    ),
  };
}

export function sumNutrientBreakdowns(
  breakdowns: (NutrientBreakdown | null | undefined)[]
): NutrientBreakdown {
  const valid = breakdowns
    .filter((b): b is NutrientBreakdown => Boolean(b))
    .map((b) => normalizeNutrientBreakdown(b));

  if (valid.length === 0) {
    return createEmptyNutrientBreakdown();
  }

  const template = createEmptyNutrientBreakdown();
  const summedMacros = sumRecords<Macronutrients>(
    template.macronutrients,
    valid.map((v) => v.macronutrients),
    2
  );
  if (
    typeof summedMacros.carbs_g === 'number' &&
    typeof summedMacros.fiber_g === 'number'
  ) {
    summedMacros.net_carbs_g = Math.max(
      0,
      roundValue(summedMacros.carbs_g - summedMacros.fiber_g, 1)
    );
  }

  return {
    macronutrients: summedMacros,
    micronutrients: sumRecords<Micronutrients>(
      template.micronutrients,
      valid.map((v) => v.micronutrients),
      2
    ),
    vitamins: sumRecords<Vitamins>(
      template.vitamins,
      valid.map((v) => v.vitamins),
      2
    ),
    other_nutrients: sumRecords<OtherNutrients>(
      template.other_nutrients!,
      valid.map((v) => v.other_nutrients),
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
