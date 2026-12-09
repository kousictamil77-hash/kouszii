import { NutrientBreakdown } from '@/lib/types';

export interface ReferenceFoodEntry {
  canonicalName: string;
  aliases: string[];
  source: string;
  per100g: NutrientBreakdown;
}

/**
 * Curated per-100g reference dataset based on ICMR-NIN Indian Food Composition Tables (IFCT)
 * and USDA SR Legacy for composite Indian dishes and staples where generic search often fails.
 * Unmeasured nutrients are kept strictly null ("Not available").
 */
export const VERIFIED_REFERENCE_FOODS: ReferenceFoodEntry[] = [
  {
    canonicalName: 'Idli (Steamed Rice & Lentil Cake)',
    aliases: ['idli', 'idly', 'steamed idli', 'rava idli'],
    source: 'ICMR-NIN IFCT / Reference Nutrition Table',
    per100g: {
      macronutrients: {
        calories_kcal: 146,
        protein_g: 4.9,
        carbs_g: 29.8,
        total_fat_g: 0.6,
        saturated_fat_g: 0.1,
        fiber_g: 1.5,
        sugar_g: 0.4,
      },
      micronutrients: {
        calcium_mg: 18,
        iron_mg: 0.9,
        magnesium_mg: 22,
        potassium_mg: 92,
        sodium_mg: 245,
        zinc_mg: 0.5,
        phosphorus_mg: 62,
      },
      vitamins: {
        vitamin_a_mcg: null,
        vitamin_b1_mg: 0.08,
        vitamin_b2_mg: 0.05,
        vitamin_b3_mg: 0.7,
        vitamin_b6_mg: null,
        vitamin_b12_mcg: null,
        vitamin_c_mg: null,
        vitamin_d_mcg: null,
        vitamin_e_mg: null,
        vitamin_k_mcg: null,
      },
    },
  },
  {
    canonicalName: 'Plain Dosa (Fermented Rice & Lentil Crepe)',
    aliases: ['dosa', 'plain dosa', 'dosai', 'crispy dosa', 'set dosa'],
    source: 'ICMR-NIN IFCT / Reference Nutrition Table',
    per100g: {
      macronutrients: {
        calories_kcal: 168,
        protein_g: 4.5,
        carbs_g: 29.0,
        total_fat_g: 3.7,
        saturated_fat_g: 0.7,
        fiber_g: 1.4,
        sugar_g: 0.5,
      },
      micronutrients: {
        calcium_mg: 20,
        iron_mg: 1.1,
        magnesium_mg: 24,
        potassium_mg: 108,
        sodium_mg: 290,
        zinc_mg: 0.6,
        phosphorus_mg: 70,
      },
      vitamins: {
        vitamin_a_mcg: null,
        vitamin_b1_mg: 0.09,
        vitamin_b2_mg: 0.05,
        vitamin_b3_mg: 0.8,
        vitamin_b6_mg: null,
        vitamin_b12_mcg: null,
        vitamin_c_mg: null,
        vitamin_d_mcg: null,
        vitamin_e_mg: null,
        vitamin_k_mcg: null,
      },
    },
  },
  {
    canonicalName: 'Masala Dosa (with Potato Filling)',
    aliases: ['masala dosa', 'potato dosa'],
    source: 'ICMR-NIN IFCT / Reference Nutrition Table',
    per100g: {
      macronutrients: {
        calories_kcal: 185,
        protein_g: 4.2,
        carbs_g: 28.5,
        total_fat_g: 6.1,
        saturated_fat_g: 1.2,
        fiber_g: 2.1,
        sugar_g: 1.1,
      },
      micronutrients: {
        calcium_mg: 22,
        iron_mg: 1.2,
        magnesium_mg: 26,
        potassium_mg: 215,
        sodium_mg: 340,
        zinc_mg: 0.6,
        phosphorus_mg: 68,
      },
      vitamins: {
        vitamin_a_mcg: null,
        vitamin_b1_mg: 0.09,
        vitamin_b2_mg: 0.05,
        vitamin_b3_mg: 1.0,
        vitamin_b6_mg: 0.14,
        vitamin_b12_mcg: null,
        vitamin_c_mg: 6.5,
        vitamin_d_mcg: null,
        vitamin_e_mg: null,
        vitamin_k_mcg: null,
      },
    },
  },
  {
    canonicalName: 'Sambar (South Indian Lentil & Vegetable Stew)',
    aliases: ['sambar', 'sambhar', 'vegetable sambar'],
    source: 'ICMR-NIN IFCT / Reference Nutrition Table',
    per100g: {
      macronutrients: {
        calories_kcal: 68,
        protein_g: 3.4,
        carbs_g: 10.2,
        total_fat_g: 1.6,
        saturated_fat_g: 0.3,
        fiber_g: 2.6,
        sugar_g: 2.1,
      },
      micronutrients: {
        calcium_mg: 32,
        iron_mg: 1.3,
        magnesium_mg: 28,
        potassium_mg: 245,
        sodium_mg: 310,
        zinc_mg: 0.5,
        phosphorus_mg: 58,
      },
      vitamins: {
        vitamin_a_mcg: 42,
        vitamin_b1_mg: 0.07,
        vitamin_b2_mg: 0.04,
        vitamin_b3_mg: 0.6,
        vitamin_b6_mg: 0.08,
        vitamin_b12_mcg: null,
        vitamin_c_mg: 7.2,
        vitamin_d_mcg: null,
        vitamin_e_mg: null,
        vitamin_k_mcg: null,
      },
    },
  },
  {
    canonicalName: 'Coconut Chutney',
    aliases: ['coconut chutney', 'chutney', 'nariyal chutney'],
    source: 'ICMR-NIN IFCT / Reference Nutrition Table',
    per100g: {
      macronutrients: {
        calories_kcal: 205,
        protein_g: 3.1,
        carbs_g: 8.5,
        total_fat_g: 18.2,
        saturated_fat_g: 14.5,
        fiber_g: 4.5,
        sugar_g: 2.4,
      },
      micronutrients: {
        calcium_mg: 18,
        iron_mg: 1.4,
        magnesium_mg: 24,
        potassium_mg: 210,
        sodium_mg: 260,
        zinc_mg: 0.6,
        phosphorus_mg: 65,
      },
      vitamins: {
        vitamin_a_mcg: null,
        vitamin_b1_mg: null,
        vitamin_b2_mg: null,
        vitamin_b3_mg: null,
        vitamin_b6_mg: null,
        vitamin_b12_mcg: null,
        vitamin_c_mg: 2.0,
        vitamin_d_mcg: null,
        vitamin_e_mg: null,
        vitamin_k_mcg: null,
      },
    },
  },
  {
    canonicalName: 'Chapati / Whole Wheat Roti',
    aliases: ['chapati', 'chappati', 'roti', 'phulka', 'wheat roti', 'whole wheat chapati'],
    source: 'ICMR-NIN IFCT / Reference Nutrition Table',
    per100g: {
      macronutrients: {
        calories_kcal: 240,
        protein_g: 7.9,
        carbs_g: 46.2,
        total_fat_g: 2.8,
        saturated_fat_g: 0.5,
        fiber_g: 6.8,
        sugar_g: 1.2,
      },
      micronutrients: {
        calcium_mg: 28,
        iron_mg: 2.9,
        magnesium_mg: 74,
        potassium_mg: 215,
        sodium_mg: 220,
        zinc_mg: 1.6,
        phosphorus_mg: 185,
      },
      vitamins: {
        vitamin_a_mcg: null,
        vitamin_b1_mg: 0.24,
        vitamin_b2_mg: 0.09,
        vitamin_b3_mg: 2.8,
        vitamin_b6_mg: 0.18,
        vitamin_b12_mcg: null,
        vitamin_c_mg: null,
        vitamin_d_mcg: null,
        vitamin_e_mg: 0.6,
        vitamin_k_mcg: null,
      },
    },
  },
  {
    canonicalName: 'Cooked Dal (Indian Lentil Curry)',
    aliases: ['dal', 'daal', 'dal tadka', 'dal fry', 'toor dal', 'moong dal', 'lentil curry'],
    source: 'ICMR-NIN IFCT / Reference Nutrition Table',
    per100g: {
      macronutrients: {
        calories_kcal: 116,
        protein_g: 6.8,
        carbs_g: 16.4,
        total_fat_g: 2.6,
        saturated_fat_g: 0.6,
        fiber_g: 4.5,
        sugar_g: 1.2,
      },
      micronutrients: {
        calcium_mg: 24,
        iron_mg: 2.1,
        magnesium_mg: 36,
        potassium_mg: 280,
        sodium_mg: 295,
        zinc_mg: 0.9,
        phosphorus_mg: 112,
      },
      vitamins: {
        vitamin_a_mcg: 18,
        vitamin_b1_mg: 0.13,
        vitamin_b2_mg: 0.06,
        vitamin_b3_mg: 0.9,
        vitamin_b6_mg: 0.12,
        vitamin_b12_mcg: null,
        vitamin_c_mg: 2.5,
        vitamin_d_mcg: null,
        vitamin_e_mg: null,
        vitamin_k_mcg: null,
      },
    },
  },
  {
    canonicalName: 'Paneer (Indian Cottage Cheese)',
    aliases: ['paneer', 'cottage cheese paneer', 'grilled paneer', 'paneer tikka'],
    source: 'ICMR-NIN IFCT / Reference Nutrition Table',
    per100g: {
      macronutrients: {
        calories_kcal: 265,
        protein_g: 18.3,
        carbs_g: 3.4,
        total_fat_g: 20.8,
        saturated_fat_g: 13.1,
        fiber_g: 0,
        sugar_g: 2.5,
      },
      micronutrients: {
        calcium_mg: 480,
        iron_mg: 0.3,
        magnesium_mg: 22,
        potassium_mg: 110,
        sodium_mg: 28,
        zinc_mg: 2.4,
        phosphorus_mg: 340,
      },
      vitamins: {
        vitamin_a_mcg: 175,
        vitamin_b1_mg: 0.04,
        vitamin_b2_mg: 0.28,
        vitamin_b3_mg: 0.2,
        vitamin_b6_mg: 0.08,
        vitamin_b12_mcg: 0.8,
        vitamin_c_mg: null,
        vitamin_d_mcg: 0.3,
        vitamin_e_mg: null,
        vitamin_k_mcg: null,
      },
    },
  },
  {
    canonicalName: 'Paneer Curry / Paneer Masala',
    aliases: ['paneer curry', 'paneer butter masala', 'kadai paneer', 'palak paneer', 'shahi paneer', 'matar paneer'],
    source: 'ICMR-NIN IFCT / Reference Nutrition Table',
    per100g: {
      macronutrients: {
        calories_kcal: 195,
        protein_g: 9.2,
        carbs_g: 7.4,
        total_fat_g: 14.5,
        saturated_fat_g: 7.4,
        fiber_g: 1.5,
        sugar_g: 3.2,
      },
      micronutrients: {
        calcium_mg: 210,
        iron_mg: 1.1,
        magnesium_mg: 24,
        potassium_mg: 225,
        sodium_mg: 380,
        zinc_mg: 1.2,
        phosphorus_mg: 175,
      },
      vitamins: {
        vitamin_a_mcg: 115,
        vitamin_b1_mg: 0.04,
        vitamin_b2_mg: 0.16,
        vitamin_b3_mg: 0.5,
        vitamin_b6_mg: 0.09,
        vitamin_b12_mcg: 0.4,
        vitamin_c_mg: 6.0,
        vitamin_d_mcg: null,
        vitamin_e_mg: null,
        vitamin_k_mcg: null,
      },
    },
  },
  {
    canonicalName: 'Chicken Curry',
    aliases: ['chicken curry', 'indian chicken curry', 'chicken masala', 'chicken gravy'],
    source: 'ICMR-NIN IFCT / Reference Nutrition Table',
    per100g: {
      macronutrients: {
        calories_kcal: 158,
        protein_g: 15.6,
        carbs_g: 4.8,
        total_fat_g: 8.6,
        saturated_fat_g: 2.3,
        fiber_g: 1.1,
        sugar_g: 2.0,
      },
      micronutrients: {
        calcium_mg: 24,
        iron_mg: 1.2,
        magnesium_mg: 24,
        potassium_mg: 265,
        sodium_mg: 390,
        zinc_mg: 1.4,
        phosphorus_mg: 165,
      },
      vitamins: {
        vitamin_a_mcg: 38,
        vitamin_b1_mg: 0.06,
        vitamin_b2_mg: 0.14,
        vitamin_b3_mg: 5.4,
        vitamin_b6_mg: 0.34,
        vitamin_b12_mcg: 0.3,
        vitamin_c_mg: 4.5,
        vitamin_d_mcg: null,
        vitamin_e_mg: null,
        vitamin_k_mcg: null,
      },
    },
  },
  {
    canonicalName: 'Chicken Biryani',
    aliases: ['chicken biryani', 'biryani', 'biriyani', 'hyderabadi biryani', 'dum biryani'],
    source: 'ICMR-NIN IFCT / Reference Nutrition Table',
    per100g: {
      macronutrients: {
        calories_kcal: 174,
        protein_g: 9.8,
        carbs_g: 21.6,
        total_fat_g: 5.4,
        saturated_fat_g: 1.4,
        fiber_g: 1.0,
        sugar_g: 0.9,
      },
      micronutrients: {
        calcium_mg: 22,
        iron_mg: 1.1,
        magnesium_mg: 24,
        potassium_mg: 185,
        sodium_mg: 365,
        zinc_mg: 1.0,
        phosphorus_mg: 118,
      },
      vitamins: {
        vitamin_a_mcg: 22,
        vitamin_b1_mg: 0.06,
        vitamin_b2_mg: 0.08,
        vitamin_b3_mg: 3.1,
        vitamin_b6_mg: 0.21,
        vitamin_b12_mcg: 0.2,
        vitamin_c_mg: 2.0,
        vitamin_d_mcg: null,
        vitamin_e_mg: null,
        vitamin_k_mcg: null,
      },
    },
  },
  {
    canonicalName: 'Vegetable Biryani / Veg Pulao',
    aliases: ['veg biryani', 'vegetable biryani', 'pulao', 'veg pulao'],
    source: 'ICMR-NIN IFCT / Reference Nutrition Table',
    per100g: {
      macronutrients: {
        calories_kcal: 142,
        protein_g: 3.2,
        carbs_g: 24.8,
        total_fat_g: 3.5,
        saturated_fat_g: 0.7,
        fiber_g: 2.1,
        sugar_g: 1.4,
      },
      micronutrients: {
        calcium_mg: 20,
        iron_mg: 0.9,
        magnesium_mg: 20,
        potassium_mg: 140,
        sodium_mg: 310,
        zinc_mg: 0.5,
        phosphorus_mg: 55,
      },
      vitamins: {
        vitamin_a_mcg: 45,
        vitamin_b1_mg: 0.05,
        vitamin_b2_mg: 0.03,
        vitamin_b3_mg: 0.8,
        vitamin_b6_mg: 0.09,
        vitamin_b12_mcg: null,
        vitamin_c_mg: 4.5,
        vitamin_d_mcg: null,
        vitamin_e_mg: null,
        vitamin_k_mcg: null,
      },
    },
  },
  {
    canonicalName: 'Steamed White Rice',
    aliases: ['steamed rice', 'white rice', 'cooked rice', 'basmati rice', 'plain rice', 'rice'],
    source: 'USDA SR Legacy Reference',
    per100g: {
      macronutrients: {
        calories_kcal: 130,
        protein_g: 2.7,
        carbs_g: 28.2,
        total_fat_g: 0.3,
        saturated_fat_g: 0.1,
        fiber_g: 0.4,
        sugar_g: 0.1,
      },
      micronutrients: {
        calcium_mg: 10,
        iron_mg: 0.2,
        magnesium_mg: 12,
        potassium_mg: 35,
        sodium_mg: 1,
        zinc_mg: 0.5,
        phosphorus_mg: 43,
      },
      vitamins: {
        vitamin_a_mcg: 0,
        vitamin_b1_mg: 0.02,
        vitamin_b2_mg: 0.01,
        vitamin_b3_mg: 0.4,
        vitamin_b6_mg: 0.09,
        vitamin_b12_mcg: 0,
        vitamin_c_mg: 0,
        vitamin_d_mcg: 0,
        vitamin_e_mg: 0.04,
        vitamin_k_mcg: 0,
      },
    },
  },
  {
    canonicalName: 'Hard-Boiled Egg',
    aliases: ['boiled egg', 'boiled eggs', 'hard boiled egg', 'egg', 'eggs'],
    source: 'USDA SR Legacy Reference',
    per100g: {
      macronutrients: {
        calories_kcal: 155,
        protein_g: 12.6,
        carbs_g: 1.1,
        total_fat_g: 10.6,
        saturated_fat_g: 3.3,
        fiber_g: 0,
        sugar_g: 1.1,
      },
      micronutrients: {
        calcium_mg: 50,
        iron_mg: 1.2,
        magnesium_mg: 10,
        potassium_mg: 126,
        sodium_mg: 124,
        zinc_mg: 1.1,
        phosphorus_mg: 172,
      },
      vitamins: {
        vitamin_a_mcg: 149,
        vitamin_b1_mg: 0.07,
        vitamin_b2_mg: 0.51,
        vitamin_b3_mg: 0.06,
        vitamin_b6_mg: 0.12,
        vitamin_b12_mcg: 1.11,
        vitamin_c_mg: 0,
        vitamin_d_mcg: 2.2,
        vitamin_e_mg: 1.03,
        vitamin_k_mcg: 0.3,
      },
    },
  },
  {
    canonicalName: 'Mixed Cooked Vegetables (Sabzi)',
    aliases: ['mixed vegetables', 'vegetable sabzi', 'sabzi', 'stir fry vegetables', 'cooked vegetables'],
    source: 'ICMR-NIN IFCT / Reference Nutrition Table',
    per100g: {
      macronutrients: {
        calories_kcal: 78,
        protein_g: 2.3,
        carbs_g: 9.8,
        total_fat_g: 3.4,
        saturated_fat_g: 0.5,
        fiber_g: 3.2,
        sugar_g: 3.4,
      },
      micronutrients: {
        calcium_mg: 34,
        iron_mg: 1.1,
        magnesium_mg: 22,
        potassium_mg: 245,
        sodium_mg: 215,
        zinc_mg: 0.4,
        phosphorus_mg: 48,
      },
      vitamins: {
        vitamin_a_mcg: 165,
        vitamin_b1_mg: 0.06,
        vitamin_b2_mg: 0.05,
        vitamin_b3_mg: 0.6,
        vitamin_b6_mg: 0.14,
        vitamin_b12_mcg: null,
        vitamin_c_mg: 18.0,
        vitamin_d_mcg: null,
        vitamin_e_mg: null,
        vitamin_k_mcg: 24.0,
      },
    },
  },
];

/**
 * Matches composite regional/Indian dishes where USDA FDC lacks coverage or returns unrelated branded snacks.
 */
export function findReferenceFoodMatch(query: string): ReferenceFoodEntry | null {
  const normalized = query.toLowerCase().trim();
  if (!normalized) return null;

  // Prefer longest alias match so "masala dosa" wins over "dosa" and "chicken biryani" wins over "biryani"
  let bestMatch: { entry: ReferenceFoodEntry; score: number } | null = null;

  for (const entry of VERIFIED_REFERENCE_FOODS) {
    for (const alias of entry.aliases) {
      if (normalized === alias) {
        return entry;
      }
      if (normalized.includes(alias)) {
        const score = alias.length + 10;
        if (!bestMatch || score > bestMatch.score) {
          bestMatch = { entry, score };
        }
      } else if (alias.includes(normalized) && normalized.length >= 3) {
        const score = normalized.length;
        if (!bestMatch || score > bestMatch.score) {
          bestMatch = { entry, score };
        }
      }
    }
  }

  return bestMatch ? bestMatch.entry : null;
}
