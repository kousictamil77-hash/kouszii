import {
  ActivityLevel,
  FitnessGoalType,
  PersonalizedDailyTargets,
  UserProfile,
} from '@/lib/types';

export const ACTIVITY_MULTIPLIERS: Record<
  ActivityLevel,
  { factor: number; label: string; description: string }
> = {
  sedentary: {
    factor: 1.2,
    label: 'Sedentary',
    description: 'Desk job, minimal planned exercise',
  },
  light: {
    factor: 1.375,
    label: 'Lightly Active',
    description: '1–3 light workouts / week',
  },
  moderate: {
    factor: 1.55,
    label: 'Moderately Active',
    description: '3–5 workouts / week',
  },
  active: {
    factor: 1.725,
    label: 'Very Active',
    description: '6–7 intense workouts / week',
  },
  very_active: {
    factor: 1.9,
    label: 'Athlete / Physical Job',
    description: 'Daily high-volume training or physical work',
  },
};

export const FITNESS_GOAL_META: Record<
  FitnessGoalType,
  { label: string; calorieDelta: number; proteinPerKg: number; description: string }
> = {
  weight_loss: {
    label: 'Weight Loss',
    calorieDelta: -450,
    proteinPerKg: 1.7,
    description: 'Moderate calorie deficit with higher protein to preserve lean muscle',
  },
  muscle_building: {
    label: 'Muscle Building',
    calorieDelta: 300,
    proteinPerKg: 1.9,
    description: 'Controlled lean calorie surplus with high protein synthesis support',
  },
  weight_maintenance: {
    label: 'Weight Maintenance',
    calorieDelta: 0,
    proteinPerKg: 1.4,
    description: 'Balanced maintenance calories and steady macronutrient intake',
  },
  general_fitness: {
    label: 'General Fitness',
    calorieDelta: 0,
    proteinPerKg: 1.35,
    description: 'Sustainable daily energy, micronutrient balance, and workout recovery',
  },
};

export function inferDefaultActivityLevel(profile: Partial<UserProfile>): ActivityLevel {
  if (profile.activity_level && ACTIVITY_MULTIPLIERS[profile.activity_level]) {
    return profile.activity_level;
  }
  const days = profile.exercise_days_per_week;
  if (typeof days === 'number' && Number.isFinite(days)) {
    if (days >= 6) return 'active';
    if (days >= 3) return 'moderate';
    if (days >= 1) return 'light';
    return 'sedentary';
  }
  if (profile.fitness_level === 'advanced') return 'active';
  if (profile.fitness_level === 'intermediate') return 'moderate';
  return 'light';
}

export function inferFitnessGoal(profile: Partial<UserProfile>): FitnessGoalType {
  if (profile.fitness_goal && FITNESS_GOAL_META[profile.fitness_goal]) {
    return profile.fitness_goal;
  }
  return 'general_fitness';
}

/**
 * Computes personalized BMR (Mifflin-St Jeor), TDEE, and daily macro/fiber/water goals.
 * Never returns the same static defaults when profile data changes; flags missing essential profile inputs.
 */
export function calculatePersonalizedDailyTargets(
  profile: Partial<UserProfile> | null | undefined,
  options?: { respectCustomProtein?: boolean; respectCustomCalories?: boolean }
): PersonalizedDailyTargets {
  const safeProfile = profile || {};
  const missing: string[] = [];

  const age = typeof safeProfile.age === 'number' && safeProfile.age > 0 ? safeProfile.age : null;
  const weightKg =
    typeof safeProfile.weight_kg === 'number' && safeProfile.weight_kg > 0
      ? safeProfile.weight_kg
      : null;
  const heightCm =
    typeof safeProfile.height_cm === 'number' && safeProfile.height_cm > 0
      ? safeProfile.height_cm
      : null;

  if (!age || age < 13 || age > 100) missing.push('Age');
  if (!weightKg || weightKg < 25 || weightKg > 300) missing.push('Weight (kg)');
  if (!heightCm || heightCm < 100 || heightCm > 250) missing.push('Height (cm)');

  const activityLevel = inferDefaultActivityLevel(safeProfile);
  const fitnessGoal = inferFitnessGoal(safeProfile);
  const goalMeta = FITNESS_GOAL_META[fitnessGoal];
  const activityMeta = ACTIVITY_MULTIPLIERS[activityLevel];

  const hasComplete = missing.length === 0;

  let bmrKcal: number | null = null;
  let tdeeKcal: number | null = null;

  if (hasComplete && age !== null && weightKg !== null && heightCm !== null) {
    // Mifflin-St Jeor equation
    const genderOffset =
      safeProfile.gender === 'male'
        ? 5
        : safeProfile.gender === 'female'
        ? -161
        : -78;
    bmrKcal = Math.round(10 * weightKg + 6.25 * heightCm - 5 * age + genderOffset);
    tdeeKcal = Math.round(bmrKcal * activityMeta.factor);
  }

  // Compute evidence-based calorie & protein goals
  const effectiveWeight = weightKg || 70;
  let dailyCalorieTarget =
    tdeeKcal !== null
      ? Math.max(1200, Math.round(tdeeKcal + goalMeta.calorieDelta))
      : Math.max(1200, Math.round(effectiveWeight * 30 + goalMeta.calorieDelta));

  if (
    options?.respectCustomCalories &&
    typeof safeProfile.daily_calorie_goal === 'number' &&
    safeProfile.daily_calorie_goal >= 800
  ) {
    dailyCalorieTarget = Math.round(safeProfile.daily_calorie_goal);
  }

  // Protein scales with body weight, goal, and slight adjustment for activity level
  const activityProteinBonus =
    activityLevel === 'active' || activityLevel === 'very_active'
      ? 0.15
      : activityLevel === 'moderate'
      ? 0.05
      : 0;
  let dailyProteinTarget = Math.max(
    40,
    Math.min(280, Math.round(effectiveWeight * (goalMeta.proteinPerKg + activityProteinBonus)))
  );

  if (
    options?.respectCustomProtein &&
    typeof safeProfile.daily_protein_goal === 'number' &&
    safeProfile.daily_protein_goal >= 20
  ) {
    dailyProteinTarget = Math.round(safeProfile.daily_protein_goal);
  }

  // Allocate ~27% calories to healthy dietary fat, protein at 4 kcal/g, remaining calories to carbs
  const fatPct = fitnessGoal === 'weight_loss' ? 0.26 : 0.28;
  const dailyFatTarget =
    typeof safeProfile.daily_fat_goal === 'number' && safeProfile.daily_fat_goal >= 25
      ? Math.round(safeProfile.daily_fat_goal)
      : Math.max(35, Math.round((dailyCalorieTarget * fatPct) / 9));

  const proteinCals = dailyProteinTarget * 4;
  const fatCals = dailyFatTarget * 9;
  const remainingCarbCals = Math.max(dailyCalorieTarget * 0.25, dailyCalorieTarget - proteinCals - fatCals);
  const dailyCarbsTarget =
    typeof safeProfile.daily_carbs_goal === 'number' && safeProfile.daily_carbs_goal >= 40
      ? Math.round(safeProfile.daily_carbs_goal)
      : Math.round(remainingCarbCals / 4);

  // Evidence-based fiber (~14 g per 1,000 kcal, minimum 25 g)
  const dailyFiberTarget =
    typeof safeProfile.daily_fiber_goal === 'number' && safeProfile.daily_fiber_goal >= 15
      ? Math.round(safeProfile.daily_fiber_goal)
      : Math.max(25, Math.round((dailyCalorieTarget / 1000) * 14));

  // Hydration target (~35 ml/kg + exercise sweat allowance)
  const exerciseMins = safeProfile.daily_goal_minutes || 30;
  const dailyWaterTargetMl =
    typeof safeProfile.daily_water_goal_ml === 'number' && safeProfile.daily_water_goal_ml >= 1200
      ? Math.round(safeProfile.daily_water_goal_ml)
      : Math.round((effectiveWeight * 35 + exerciseMins * 8) / 100) * 100;

  return {
    has_complete_profile: hasComplete,
    missing_fields: missing,
    bmr_kcal: bmrKcal,
    tdee_kcal: tdeeKcal,
    daily_calorie_target: dailyCalorieTarget,
    daily_protein_target_g: dailyProteinTarget,
    daily_carbs_target_g: dailyCarbsTarget,
    daily_fat_target_g: dailyFatTarget,
    daily_fiber_target_g: dailyFiberTarget,
    daily_water_target_ml: dailyWaterTargetMl,
    fitness_goal: fitnessGoal,
    activity_level: activityLevel,
    goal_label: goalMeta.label,
    methodology_note: hasComplete
      ? `Mifflin-St Jeor BMR (${bmrKcal} kcal) × ${activityMeta.factor} (${activityMeta.label}) = ${tdeeKcal} kcal TDEE, adjusted for ${goalMeta.label}.`
      : `Missing essential profile metrics (${missing.join(', ')}). Complete your profile below for an accurate BMR/TDEE calculation.`,
    disclaimer:
      'All targets are evidence-based estimates for general wellness and fitness tracking—not medical prescriptions.',
  };
}
