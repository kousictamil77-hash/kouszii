import {
  DietaryPreference,
  FitnessGoalType,
  FoodCoachQaSummary,
  FoodCoachRecommendations,
  MatchedFoodItemNutrition,
  NutrientBreakdown,
} from '@/lib/types';

export interface CoachUserNutritionContext {
  fitnessGoal?: FitnessGoalType;
  dietaryPreference?: DietaryPreference;
  dailyCalorieTarget?: number;
  dailyProteinTarget?: number;
  dailyCarbsTarget?: number;
  dailyFatTarget?: number;
  consumedCaloriesToday?: number;
  consumedProteinToday?: number;
  consumedCarbsToday?: number;
  consumedFatToday?: number;
}

export function buildNutritionCoachRecommendations(
  mealTitle: string,
  totals: NutrientBreakdown,
  items: MatchedFoodItemNutrition[],
  userContext?: CoachUserNutritionContext
): FoodCoachRecommendations {
  const m = totals.macronutrients;
  const micro = totals.micronutrients;
  const vit = totals.vitamins;

  const beneficial: string[] = [];
  const excessive: string[] = [];
  const eatMoreOf: string[] = [];
  const consumeLessOf: string[] = [];
  const alternatives: string[] = [];
  const proteinBoosters: string[] = [];
  const calorieSuggestions: string[] = [];

  const calories = m.calories_kcal ?? 0;
  const protein = m.protein_g ?? 0;
  const carbs = m.carbs_g ?? 0;
  const fat = m.total_fat_g ?? 0;
  const satFat = m.saturated_fat_g ?? 0;
  const fiber = m.fiber_g ?? 0;
  const sugar = m.sugar_g ?? 0;
  const sodium = micro.sodium_mg ?? 0;
  const iron = micro.iron_mg ?? 0;
  const calcium = micro.calcium_mg ?? 0;
  const potassium = micro.potassium_mg ?? 0;
  const magnesium = micro.magnesium_mg ?? 0;
  const vitC = vit.vitamin_c_mg ?? 0;
  const vitA = vit.vitamin_a_mcg ?? 0;
  const vitB12 = vit.vitamin_b12_mcg ?? 0;
  const vitD = vit.vitamin_d_mcg ?? 0;

  const goal: FitnessGoalType = userContext?.fitnessGoal || 'general_fitness';
  const diet: DietaryPreference = userContext?.dietaryPreference || 'balanced';

  const calTarget = userContext?.dailyCalorieTarget;
  const protTarget = userContext?.dailyProteinTarget;
  const remCalories =
    typeof calTarget === 'number'
      ? Math.round(calTarget - (userContext?.consumedCaloriesToday ?? 0))
      : null;
  const remProtein =
    typeof protTarget === 'number'
      ? Math.round((protTarget - (userContext?.consumedProteinToday ?? 0)) * 10) / 10
      : null;

  // 1. Key Q&A Summary answers for the scanned meal
  const proteinPer100Cal = calories > 0 ? (protein / calories) * 100 : 0;
  const isHighProtein =
    m.protein_g === null
      ? 'Protein data was not available for all items in this scan.'
      : protein >= 20 || proteinPer100Cal >= 7.5
      ? `Yes — provides ${protein.toFixed(1)} g of protein (${calories > 0 ? `${Math.round((protein * 4 * 100) / calories)}% of calories from protein` : 'high density'}).`
      : protein >= 10
      ? `Moderate protein (${protein.toFixed(1)} g). Consider adding a lean protein side if aiming for higher daily protein.`
      : `Low protein (${protein.toFixed(1)} g). Best paired with a dedicated protein source.`;

  const caloriesSummary =
    m.calories_kcal === null
      ? 'Calorie data not available.'
      : `${Math.round(calories)} kcal estimated${calTarget ? ` (~${Math.round((calories / calTarget) * 100)}% of your ${calTarget.toLocaleString()} kcal daily goal)` : ''}.`;

  const sugarSummary =
    m.sugar_g === null
      ? 'Sugar breakdown is not available in the matched record.'
      : sugar <= 5
      ? `Low sugar (${sugar.toFixed(1)} g).`
      : sugar <= 15
      ? `Moderate total sugar (${sugar.toFixed(1)} g).`
      : `Higher sugar (${sugar.toFixed(1)} g) — watch sugary drinks or sweet sauces later today.`;

  const isHighCarbs =
    m.carbs_g === null
      ? 'Carbohydrate breakdown is not available.'
      : carbs >= 45
      ? `Yes — carbohydrate-rich meal (${carbs.toFixed(1)} g carbs, ${m.fiber_g !== null ? `${fiber.toFixed(1)} g fibre` : 'fibre N/A'}).`
      : carbs >= 20
      ? `Moderate carbohydrates (${carbs.toFixed(1)} g${m.fiber_g !== null ? `, ${fiber.toFixed(1)} g fibre` : ''}).`
      : `Low in carbohydrates (${carbs.toFixed(1)} g).`;

  const fatSummary =
    m.total_fat_g === null
      ? 'Fat breakdown is not available.'
      : `${fat.toFixed(1)} g total fat${m.saturated_fat_g !== null ? ` (${satFat.toFixed(1)} g saturated)` : ''}.`;

  const notableMicros: string[] = [];
  if (iron >= 1.5) notableMicros.push(`Iron (${iron.toFixed(1)} mg)`);
  if (calcium >= 80) notableMicros.push(`Calcium (${Math.round(calcium)} mg)`);
  if (potassium >= 250) notableMicros.push(`Potassium (${Math.round(potassium)} mg)`);
  if (magnesium >= 35) notableMicros.push(`Magnesium (${Math.round(magnesium)} mg)`);
  if (vitC >= 8) notableMicros.push(`Vitamin C (${vitC.toFixed(1)} mg)`);
  if (vitA >= 70) notableMicros.push(`Vitamin A (${Math.round(vitA)} µg)`);
  if (vitB12 >= 0.4) notableMicros.push(`Vitamin B12 (${vitB12.toFixed(2)} µg)`);
  if (vitD >= 1) notableMicros.push(`Vitamin D (${vitD.toFixed(1)} µg)`);

  const vitaminsMineralsSummary =
    notableMicros.length > 0
      ? `Notable micronutrients: ${notableMicros.join(', ')}.`
      : 'See Sections 3 & 6 for full measured vitamin and mineral breakdown.';

  let goalSuitability = 'Fits well within a balanced daily meal plan when portioned appropriately.';
  if (goal === 'weight_loss') {
    if (protein >= 18 && calories <= 550) {
      goalSuitability = 'Strong fit for Weight Loss — high satiety protein at moderate calories.';
    } else if (calories > 650 || satFat >= 9) {
      goalSuitability =
        'Calorie-dense for a Weight Loss goal; consider a slightly smaller portion (~0.75×) paired with steamed vegetables or salad.';
    } else {
      goalSuitability =
        'Moderate fit for Weight Loss — add extra non-starchy veggies or lean protein to increase fullness per calorie.';
    }
  } else if (goal === 'muscle_building') {
    if (protein >= 22) {
      goalSuitability = 'Great fit for Muscle Building — delivers solid protein toward hypertrophy recovery.';
    } else {
      goalSuitability =
        'Moderate fit for Muscle Building — boost protein by pairing with eggs, paneer, chicken, curd, or tofu.';
    }
  }

  const qa: FoodCoachQaSummary = {
    is_high_protein: isHighProtein,
    calories_summary: caloriesSummary,
    sugar_summary: sugarSummary,
    is_high_carbs: isHighCarbs,
    fat_summary: fatSummary,
    vitamins_minerals_summary: vitaminsMineralsSummary,
    goal_suitability: goalSuitability,
  };

  // Beneficial nutrients
  if (protein >= 15) {
    beneficial.push(`Strong protein contribution (${protein.toFixed(1)} g) supporting muscle repair and fullness.`);
  } else if (protein >= 8) {
    beneficial.push(`Moderate protein content (${protein.toFixed(1)} g) contributing to your daily intake.`);
  }
  if (fiber >= 5) {
    beneficial.push(`Good dietary fibre (${fiber.toFixed(1)} g) supporting digestion and steady energy.`);
  }
  if (iron >= 2.2) {
    beneficial.push(`Useful iron (${iron.toFixed(1)} mg) supporting normal oxygen transport and energy.`);
  }
  if (calcium >= 120) {
    beneficial.push(`Contains calcium (${Math.round(calcium)} mg) supporting bone strength.`);
  }
  if (potassium >= 320) {
    beneficial.push(`Rich in potassium (${Math.round(potassium)} mg) supporting electrolyte & muscle balance.`);
  }
  if (vitC >= 12) {
    beneficial.push(`Provides Vitamin C (${vitC.toFixed(1)} mg), which enhances plant iron absorption.`);
  }
  if (vitB12 >= 0.5) {
    beneficial.push(`Contains Vitamin B12 (${vitB12.toFixed(2)} µg) supporting nervous system function.`);
  }
  if (beneficial.length === 0) {
    beneficial.push('Provides everyday energy to fuel workouts and recovery.');
  }

  // Excessive nutrients
  if (sodium >= 700) {
    excessive.push(`High sodium (~${Math.round(sodium)} mg) — close to a third of a typical ~2,300 mg daily upper limit.`);
    consumeLessOf.push('Limit added salt, pickles, papad, or salty sauces in your remaining meals.');
  }
  if (satFat >= 7) {
    excessive.push(`Higher saturated fat (${satFat.toFixed(1)} g) — go lighter on butter, ghee, or creamy sauces later today.`);
    consumeLessOf.push('Avoid deep-fried snacks and heavy cream/ghee toppings for the rest of today.');
  }
  if (sugar >= 18) {
    excessive.push(`Elevated sugar (${sugar.toFixed(1)} g) — avoid sugary beverages alongside this meal.`);
    consumeLessOf.push('Cut back on sweetened tea/coffee, juices, or desserts today.');
  }
  if (calories >= 750 || (remCalories !== null && calories > remCalories + 150)) {
    excessive.push(
      remCalories !== null && calories > remCalories
        ? `This serving (~${Math.round(calories)} kcal) exceeds your remaining ${Math.max(0, remCalories)} kcal daily budget.`
        : `Calorie-dense serving (~${Math.round(calories)} kcal) — watch portion size if targeting fat loss.`
    );
  }
  if (excessive.length === 0) {
    excessive.push('No major excess flagged in calories, sodium, saturated fat, or sugar for a balanced single meal.');
  }

  // Eat more of
  if (fiber < 5) {
    eatMoreOf.push('Add high-fibre vegetables (cucumber-tomato salad, sautéed spinach, broccoli, or sprouts).');
  }
  if (protein < 15 && (remProtein === null || remProtein > 5)) {
    eatMoreOf.push('Pair with a lean protein source so this meal hits ~20–25 g of protein.');
  }
  if (potassium < 300) {
    eatMoreOf.push('Include potassium-rich whole foods like spinach, tomato, curd, or banana later today.');
  }
  if (eatMoreOf.length === 0) {
    eatMoreOf.push('Maintain vegetable variety and consistent water intake across the day.');
  }

  if (consumeLessOf.length === 0) {
    consumeLessOf.push('Minimize ultra-processed snacks, sugary drinks, and excess cooking oil.');
  }

  // Remaining-aware protein suggestions (never push unnecessary increases!)
  const dietFoods =
    diet === 'vegan'
      ? 'tofu, tempeh, soaked soya chunks, roasted chana, moong/masoor dal, or plant protein'
      : diet === 'vegetarian'
      ? 'low-fat paneer, Greek yogurt / hung curd, moong dal, chickpeas, or soya chunks'
      : diet === 'eggetarian'
      ? 'boiled eggs, paneer, Greek yogurt / thick curd, dal, or soya chunks'
      : 'eggs, grilled chicken breast, fish, paneer, dal, or Greek yogurt';

  if (remProtein !== null) {
    if (remProtein <= 0) {
      proteinBoosters.push(
        `You have already met your daily protein target (${protTarget} g). No additional protein boost is needed today—focus on balanced vegetables and hydration.`
      );
    } else if (remProtein <= 15) {
      proteinBoosters.push(
        `You only need ~${remProtein} g more protein today. A small bowl of Greek yogurt/curd, 2 egg whites, or roasted chana (~20–30 g) easily closes your gap.`
      );
    } else {
      proteinBoosters.push(
        `You need another ${remProtein} g of protein today to reach your ${protTarget} g target. Consider adding ${dietFoods}, depending on your meal plan.`
      );
      if (remCalories !== null && remCalories < 400) {
        proteinBoosters.push(
          `Since remaining calories are modest (~${Math.max(0, remCalories)} kcal), pick high-protein / low-calorie options such as egg whites, grilled chicken, low-fat paneer, or plain Greek yogurt.`
        );
      }
    }
  } else {
    proteinBoosters.push(
      `To boost protein sustainably, pair meals with ${dietFoods}.`
    );
  }

  // Remaining-aware calorie suggestions
  if (remCalories !== null) {
    if (remCalories <= 0) {
      calorieSuggestions.push(
        `You have reached your ${calTarget?.toLocaleString()} kcal daily calorie target. Keep remaining intake very light (water, herbal tea, or non-starchy greens if hungry).`
      );
    } else if (remCalories < 250) {
      calorieSuggestions.push(
        `You have ~${remCalories} kcal remaining today. Choose light, nutrient-dense options like clear soup, cucumber salad, buttermilk, or berries.`
      );
    } else {
      calorieSuggestions.push(
        `You have ~${remCalories.toLocaleString()} kcal remaining today to reach your ${calTarget?.toLocaleString()} kcal goal.`
      );
    }
  }

  // Healthier alternatives
  const lowerTitle = `${mealTitle} ${items.map((i) => i.item_name).join(' ')}`.toLowerCase();
  if (lowerTitle.includes('rice') || lowerTitle.includes('biryani')) {
    alternatives.push('Substitute part of refined white rice with brown rice, millets, quinoa, or extra veggies/dal to slow glucose spikes.');
  }
  if (lowerTitle.includes('dosa') || lowerTitle.includes('curry') || lowerTitle.includes('paneer')) {
    alternatives.push('Opt for minimal oil/ghee, tandoori/grilled paneer instead of heavy cream gravy, or steamed idli for fewer fat calories.');
  }
  if (lowerTitle.includes('fried') || lowerTitle.includes('crispy') || fat > 22) {
    alternatives.push('Choose steaming, grilling, air-frying, or boiling instead of deep-frying.');
  }
  if (alternatives.length === 0) {
    alternatives.push('Favor whole-grain staples (whole-wheat chapati, oats, brown rice) paired with fresh whole foods.');
  }

  const calNote = m.calories_kcal !== null ? `~${Math.round(calories)} kcal` : 'estimated energy';
  const protNote = m.protein_g !== null ? `${protein.toFixed(1)} g protein` : 'measured protein';

  return {
    beneficial_nutrients: beneficial,
    excessive_nutrients: excessive,
    eat_more_of: eatMoreOf,
    consume_less_of: consumeLessOf,
    healthier_alternatives: alternatives,
    protein_boosters: proteinBoosters,
    calorie_suggestions: calorieSuggestions,
    qa,
    summary_note: `${mealTitle} provides ${calNote} and ${protNote} across ${items.length} recognized item${items.length === 1 ? '' : 's'}.`,
    disclaimer:
      'Values are estimates from AI portion analysis and verified nutrition databases for general fitness guidance only—not medical advice or diagnosis.',
  };
}
