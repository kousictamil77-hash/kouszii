import { NutrientBreakdown } from '@/lib/types';
import { createEmptyNutrientBreakdown, normalizeNutrientBreakdown } from './scaling';
import { findReferenceFoodMatch } from './indianAndCommonFoods';

interface UsdaFoodNutrient {
  nutrientNumber?: string;
  nutrientId?: number;
  nutrientName?: string;
  unitName?: string;
  value?: number;
}

interface UsdaSearchFood {
  fdcId: number;
  description: string;
  dataType?: string;
  foodNutrients?: UsdaFoodNutrient[];
}

export interface NutritionLookupResult {
  matchedFoodName: string | null;
  dataSource: string;
  fdcId: number | null;
  per100g: NutrientBreakdown | null;
}

const USDA_SEARCH_ENDPOINT = 'https://api.nal.usda.gov/fdc/v1/foods/search';

const COMPOSITE_INDIAN_DISH_KEYWORDS = [
  'idli',
  'idly',
  'dosa',
  'dosai',
  'sambar',
  'sambhar',
  'chutney',
  'chapati',
  'chappati',
  'roti',
  'phulka',
  'dal',
  'daal',
  'paneer',
  'biryani',
  'biriyani',
  'pulao',
  'sabzi',
];

function extractUsdaNutrient(nutrients: UsdaFoodNutrient[], idList: number[], numList: string[]): number | null {
  for (const n of nutrients) {
    if (
      (n.nutrientId !== undefined && idList.includes(n.nutrientId)) ||
      (n.nutrientNumber !== undefined && numList.includes(String(n.nutrientNumber)))
    ) {
      if (typeof n.value === 'number' && Number.isFinite(n.value)) {
        return Math.round(n.value * 100) / 100;
      }
    }
  }
  return null;
}

function sumOptionalUsdaNutrients(
  nutrients: UsdaFoodNutrient[],
  idList: number[],
  numList: string[]
): number | null {
  let hasAny = false;
  let total = 0;
  for (const n of nutrients) {
    if (
      (n.nutrientId !== undefined && idList.includes(n.nutrientId)) ||
      (n.nutrientNumber !== undefined && numList.includes(String(n.nutrientNumber)))
    ) {
      if (typeof n.value === 'number' && Number.isFinite(n.value)) {
        total += n.value;
        hasAny = true;
      }
    }
  }
  return hasAny ? Math.round(total * 100) / 100 : null;
}

function mapUsdaNutrientsToBreakdown(nutrients: UsdaFoodNutrient[]): NutrientBreakdown {
  const breakdown = createEmptyNutrientBreakdown();

  // Macronutrients
  breakdown.macronutrients.calories_kcal = extractUsdaNutrient(nutrients, [1008, 2047, 2048], ['208', '957', '958']);
  breakdown.macronutrients.protein_g = extractUsdaNutrient(nutrients, [1003], ['203']);
  breakdown.macronutrients.carbs_g = extractUsdaNutrient(nutrients, [1005], ['205']);
  breakdown.macronutrients.total_fat_g = extractUsdaNutrient(nutrients, [1004], ['204']);
  breakdown.macronutrients.saturated_fat_g = extractUsdaNutrient(nutrients, [1258], ['606']);
  breakdown.macronutrients.trans_fat_g = extractUsdaNutrient(nutrients, [1257], ['605']);
  breakdown.macronutrients.monounsaturated_fat_g = extractUsdaNutrient(nutrients, [1292], ['645']);
  breakdown.macronutrients.polyunsaturated_fat_g = extractUsdaNutrient(nutrients, [1293], ['646']);
  breakdown.macronutrients.fiber_g = extractUsdaNutrient(nutrients, [1079], ['291']);
  breakdown.macronutrients.sugar_g = extractUsdaNutrient(nutrients, [2000, 1063], ['269']);
  breakdown.macronutrients.added_sugar_g = extractUsdaNutrient(nutrients, [1235], ['539']);

  if (
    typeof breakdown.macronutrients.carbs_g === 'number' &&
    typeof breakdown.macronutrients.fiber_g === 'number'
  ) {
    breakdown.macronutrients.net_carbs_g = Math.max(
      0,
      Math.round((breakdown.macronutrients.carbs_g - breakdown.macronutrients.fiber_g) * 10) / 10
    );
  }

  // Micronutrients (Minerals)
  breakdown.micronutrients.calcium_mg = extractUsdaNutrient(nutrients, [1087], ['301']);
  breakdown.micronutrients.iron_mg = extractUsdaNutrient(nutrients, [1089], ['303']);
  breakdown.micronutrients.magnesium_mg = extractUsdaNutrient(nutrients, [1090], ['304']);
  breakdown.micronutrients.potassium_mg = extractUsdaNutrient(nutrients, [1092], ['306']);
  breakdown.micronutrients.sodium_mg = extractUsdaNutrient(nutrients, [1093], ['307']);
  breakdown.micronutrients.zinc_mg = extractUsdaNutrient(nutrients, [1095], ['309']);
  breakdown.micronutrients.phosphorus_mg = extractUsdaNutrient(nutrients, [1091], ['305']);
  breakdown.micronutrients.selenium_mcg = extractUsdaNutrient(nutrients, [1103], ['317']);
  breakdown.micronutrients.copper_mg = extractUsdaNutrient(nutrients, [1098], ['312']);
  breakdown.micronutrients.manganese_mg = extractUsdaNutrient(nutrients, [1101], ['315']);

  // Vitamins
  breakdown.vitamins.vitamin_a_mcg = extractUsdaNutrient(nutrients, [1106], ['320']);
  breakdown.vitamins.vitamin_b1_mg = extractUsdaNutrient(nutrients, [1165], ['404']);
  breakdown.vitamins.vitamin_b2_mg = extractUsdaNutrient(nutrients, [1166], ['405']);
  breakdown.vitamins.vitamin_b3_mg = extractUsdaNutrient(nutrients, [1167], ['406']);
  breakdown.vitamins.vitamin_b5_mg = extractUsdaNutrient(nutrients, [1170], ['410']);
  breakdown.vitamins.vitamin_b6_mg = extractUsdaNutrient(nutrients, [1175], ['415']);
  breakdown.vitamins.vitamin_b9_mcg = extractUsdaNutrient(nutrients, [1177, 1186, 1190], ['417', '431', '435']);
  breakdown.vitamins.vitamin_b12_mcg = extractUsdaNutrient(nutrients, [1178], ['418']);
  breakdown.vitamins.vitamin_c_mg = extractUsdaNutrient(nutrients, [1162], ['401']);
  breakdown.vitamins.vitamin_d_mcg = extractUsdaNutrient(nutrients, [1114], ['328']);
  breakdown.vitamins.vitamin_e_mg = extractUsdaNutrient(nutrients, [1109], ['323']);
  breakdown.vitamins.vitamin_k_mcg = extractUsdaNutrient(nutrients, [1185], ['430']);

  // Other Nutrients
  breakdown.other_nutrients = {
    cholesterol_mg: extractUsdaNutrient(nutrients, [1253], ['601']),
    omega_3_g: sumOptionalUsdaNutrients(nutrients, [1404, 1278, 1272], ['851', '629', '621']),
    omega_6_g: sumOptionalUsdaNutrients(nutrients, [1316, 1271], ['675', '620']),
  };

  return breakdown;
}

function scoreUsdaFood(food: UsdaSearchFood, query: string): number {
  let score = 0;
  const dt = (food.dataType || '').toLowerCase();
  if (dt.includes('foundation')) score += 40;
  else if (dt.includes('sr legacy')) score += 35;
  else if (dt.includes('survey')) score += 25;
  else score += 5; // Branded foods get lower priority than whole/cooked reference entries

  const desc = (food.description || '').toLowerCase();
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);

  for (const token of tokens) {
    if (desc.includes(token)) score += 10;
  }

  // Prefer foods with richer nutrient coverage
  score += Math.min(20, (food.foodNutrients?.length || 0) / 3);
  return score;
}

async function queryUsdaFoodDataCentral(query: string): Promise<NutritionLookupResult | null> {
  const apiKey = process.env.USDA_FDC_API_KEY || 'DEMO_KEY';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);

  try {
    const res = await fetch(`${USDA_SEARCH_ENDPOINT}?api_key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query,
        pageSize: 8,
        dataType: ['Foundation', 'SR Legacy', 'Survey (FNDDS)', 'Branded'],
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      return null;
    }

    const json = await res.json();
    const foods: UsdaSearchFood[] = Array.isArray(json?.foods) ? json.foods : [];
    if (foods.length === 0) return null;

    const sorted = [...foods].sort((a, b) => scoreUsdaFood(b, query) - scoreUsdaFood(a, query));
    const best = sorted[0];
    if (!best || !best.foodNutrients || best.foodNutrients.length === 0) {
      return null;
    }

    const per100g = mapUsdaNutrientsToBreakdown(best.foodNutrients);
    if (
      per100g.macronutrients.calories_kcal === null &&
      per100g.macronutrients.protein_g === null
    ) {
      return null;
    }

    return {
      matchedFoodName: best.description,
      dataSource: `USDA FoodData Central (${best.dataType || 'FDC'})`,
      fdcId: best.fdcId,
      per100g,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Looks up verified nutrition data per 100g.
 * Uses ICMR-NIN / SR Legacy reference for composite Indian dishes where USDA lacks coverage,
 * and USDA FoodData Central as the primary verified database for all foods.
 */
export async function lookupVerifiedNutrition(
  itemName: string,
  usdaSearchQuery?: string
): Promise<NutritionLookupResult> {
  const combinedText = `${itemName} ${usdaSearchQuery || ''}`.toLowerCase();
  const isCompositeIndianDish = COMPOSITE_INDIAN_DISH_KEYWORDS.some((kw) =>
    combinedText.includes(kw)
  );

  // For composite Indian dishes (idli, dosa, sambar, chapati, dal, paneer, biryani), check IFCT reference first
  // because USDA FDC often lacks them or returns unrelated packaged snacks.
  if (isCompositeIndianDish) {
    const refMatch = findReferenceFoodMatch(itemName) || findReferenceFoodMatch(usdaSearchQuery || '');
    if (refMatch) {
      return {
        matchedFoodName: refMatch.canonicalName,
        dataSource: refMatch.source,
        fdcId: null,
        per100g: normalizeNutrientBreakdown(refMatch.per100g),
      };
    }
  }

  // Primary lookup against USDA FoodData Central
  const primaryQuery = (usdaSearchQuery || itemName).trim();
  const usdaResult = await queryUsdaFoodDataCentral(primaryQuery);
  if (usdaResult) {
    return usdaResult;
  }

  // Fallback check if itemName differs from usdaSearchQuery
  if (usdaSearchQuery && itemName.trim().toLowerCase() !== usdaSearchQuery.trim().toLowerCase()) {
    const secondaryUsda = await queryUsdaFoodDataCentral(itemName.trim());
    if (secondaryUsda) {
      return secondaryUsda;
    }
  }

  // Fallback to verified reference table for common staples (boiled egg, steamed rice, etc.) when USDA is rate-limited
  const fallbackRef = findReferenceFoodMatch(itemName) || findReferenceFoodMatch(usdaSearchQuery || '');
  if (fallbackRef) {
    return {
      matchedFoodName: fallbackRef.canonicalName,
      dataSource: fallbackRef.source,
      fdcId: null,
      per100g: normalizeNutrientBreakdown(fallbackRef.per100g),
    };
  }

  return {
    matchedFoodName: null,
    dataSource: 'Unavailable in nutrition database',
    fdcId: null,
    per100g: null,
  };
}
