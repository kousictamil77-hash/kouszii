import { FoodCoachRecommendations, MatchedFoodItemNutrition, NutrientBreakdown } from '@/lib/types';

export function buildNutritionCoachRecommendations(
  mealTitle: string,
  totals: NutrientBreakdown,
  items: MatchedFoodItemNutrition[]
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
  const vitC = vit.vitamin_c_mg ?? 0;
  const vitB12 = vit.vitamin_b12_mcg ?? 0;

  // Beneficial nutrients
  if (protein >= 15) {
    beneficial.push(`Strong protein contribution (${protein.toFixed(1)} g) supporting muscle maintenance and satiety.`);
  } else if (protein >= 8) {
    beneficial.push(`Moderate protein content (${protein.toFixed(1)} g) to help support daily protein intake.`);
  }

  if (fiber >= 5) {
    beneficial.push(`Good dietary fiber (${fiber.toFixed(1)} g) supporting steady digestion and fullness.`);
  }
  if (iron >= 2.5) {
    beneficial.push(`Notable iron content (${iron.toFixed(1)} mg) supporting normal oxygen transport and energy metabolism.`);
  }
  if (calcium >= 150) {
    beneficial.push(`Useful calcium (${Math.round(calcium)} mg) contributing toward bone maintenance.`);
  }
  if (potassium >= 350) {
    beneficial.push(`Rich in potassium (${Math.round(potassium)} mg) supporting normal muscle and fluid balance.`);
  }
  if (vitC >= 12) {
    beneficial.push(`Provides Vitamin C (${vitC.toFixed(1)} mg), which also helps iron absorption.`);
  }
  if (vitB12 >= 0.5) {
    beneficial.push(`Contains Vitamin B12 (${vitB12.toFixed(2)} mcg) supporting normal nervous system and energy function.`);
  }

  if (beneficial.length === 0) {
    beneficial.push('Provides accessible energy to fuel your daily activity and recovery.');
  }

  // Excessive nutrients to watch
  if (sodium >= 700) {
    excessive.push(`High sodium estimate (~${Math.round(sodium)} mg) — represents a large share of a typical ~2,300 mg daily limit.`);
    consumeLessOf.push('Reduce added table salt, heavy pickles, or salty sauces/chutneys alongside this meal.');
  }
  if (satFat >= 7) {
    excessive.push(`Elevated saturated fat (${satFat.toFixed(1)} g) — keep an eye on creamy gravies, ghee, or butter across the rest of the day.`);
    consumeLessOf.push('Limit rich cream, butter, or deep-fried toppings in your remaining meals.');
  }
  if (sugar >= 18) {
    excessive.push(`Relatively high total sugar (${sugar.toFixed(1)} g) which may cause faster energy dips.`);
    consumeLessOf.push('Cut back on sweetened beverages or added sugars with this meal.');
  }
  if (calories >= 750) {
    excessive.push(`Calorie-dense serving (~${Math.round(calories)} kcal) — balance portion sizes or pair with lighter meals later today.`);
  }

  if (excessive.length === 0) {
    excessive.push('No major excess flagged in calories, sodium, saturated fat, or sugar for a typical single meal.');
  }

  // Eat more of
  if (fiber < 5) {
    eatMoreOf.push('Add non-starchy vegetables, leafy greens, or a fresh cucumber-tomato salad to raise fiber and micronutrients.');
  }
  if (protein < 15) {
    eatMoreOf.push('Include a dedicated lean protein source so this meal hits at least 20–25 g of protein.');
  }
  if (potassium < 300) {
    eatMoreOf.push('Pair with potassium-rich whole foods such as spinach, tomato, avocado, or banana.');
  }
  if (eatMoreOf.length === 0) {
    eatMoreOf.push('Keep pairing balanced portions of whole vegetables and hydration alongside your meals.');
  }

  if (consumeLessOf.length === 0) {
    consumeLessOf.push('Minimize deep-fried sides, sugary drinks, and extra refined oil.');
  }

  // Context-aware practical alternatives
  const lowerTitle = `${mealTitle} ${items.map((i) => i.item_name).join(' ')}`.toLowerCase();
  if (lowerTitle.includes('rice') || lowerTitle.includes('biryani')) {
    alternatives.push('Swap a portion of white rice for brown rice, quinoa, or extra lentils/vegetables for higher fiber.');
  }
  if (lowerTitle.includes('dosa') || lowerTitle.includes('curry') || lowerTitle.includes('paneer')) {
    alternatives.push('Choose lighter oil/ghee preparation, grilled paneer tikka over creamy gravy, or steamed idli for lower fat.');
  }
  if (lowerTitle.includes('fried') || lowerTitle.includes('crispy') || fat > 22) {
    alternatives.push('Opt for steaming, grilling, air-frying, or boiling instead of deep-frying to trim excess fat calories.');
  }
  if (alternatives.length === 0) {
    alternatives.push('Pair refined grains with whole grains (like whole-wheat chapati or oats) and fresh vegetables.');
  }

  // Complementary foods to improve protein intake
  if (protein < 25) {
    proteinBoosters.push('Add 2 boiled eggs (+12.6 g protein) or 100 g grilled paneer/tofu (+14–18 g protein).');
    proteinBoosters.push('Pair with a bowl of thick moong/toor dal, boiled chickpeas, or roasted chana (+7–10 g protein).');
    proteinBoosters.push('Include a cup of plain Greek yogurt / thick curd (+10–15 g protein).');
  } else {
    proteinBoosters.push('This meal already provides solid protein; maintain consistency across your other meals with eggs, curd, dal, or lean poultry.');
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
    summary_note: `${mealTitle} provides ${calNote} and ${protNote} across ${items.length} recognized item${items.length === 1 ? '' : 's'}.`,
    disclaimer:
      'Nutrition values are estimates based on visual portion recognition and reference databases for general fitness tracking only—not medical advice or diagnosis.',
  };
}
