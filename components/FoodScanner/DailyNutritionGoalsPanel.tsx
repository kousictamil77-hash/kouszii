'use client';

import React, { useState, useEffect } from 'react';
import {
  ActivityLevel,
  DailyNutritionSummary,
  DietaryPreference,
  FitnessGoalType,
  PersonalizedDailyTargets,
  UserProfile,
} from '@/lib/types';
import {
  ACTIVITY_MULTIPLIERS,
  FITNESS_GOAL_META,
} from '@/lib/nutrition/requirements';
import {
  Target,
  Flame,
  Dumbbell,
  Wheat,
  Droplets,
  Leaf,
  GlassWater,
  AlertTriangle,
  SlidersHorizontal,
  CheckCircle2,
  Info,
  RotateCcw,
} from 'lucide-react';

interface DailyNutritionGoalsPanelProps {
  profile: UserProfile;
  targets: PersonalizedDailyTargets;
  todaySummary: DailyNutritionSummary;
  onSaveProfileNutritionSettings: (patch: Partial<UserProfile>, resetOverrides?: boolean) => void;
  onAdjustWaterMl: (deltaMl: number) => void;
}

export function DailyNutritionGoalsPanel({
  profile,
  targets,
  todaySummary,
  onSaveProfileNutritionSettings,
  onAdjustWaterMl,
}: DailyNutritionGoalsPanelProps) {
  const [editorOpen, setEditorOpen] = useState(!targets.has_complete_profile);
  const [age, setAge] = useState<number>(profile.age || 25);
  const [weightKg, setWeightKg] = useState<number>(profile.weight_kg || 70);
  const [heightCm, setHeightCm] = useState<number>(profile.height_cm || 175);
  const [gender, setGender] = useState<'male' | 'female' | 'other'>(profile.gender || 'male');
  const [activityLevel, setActivityLevel] = useState<ActivityLevel>(targets.activity_level);
  const [fitnessGoal, setFitnessGoal] = useState<FitnessGoalType>(targets.fitness_goal);
  const [exerciseDays, setExerciseDays] = useState<number>(profile.exercise_days_per_week ?? 3);
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState<number>(profile.daily_goal_minutes || 30);
  const [dietaryPreference, setDietaryPreference] = useState<DietaryPreference>(
    profile.dietary_preference || 'balanced'
  );

  useEffect(() => {
    setAge(profile.age || 25);
    setWeightKg(profile.weight_kg || 70);
    setHeightCm(profile.height_cm || 175);
    setGender(profile.gender || 'male');
    setActivityLevel(targets.activity_level);
    setFitnessGoal(targets.fitness_goal);
    setExerciseDays(profile.exercise_days_per_week ?? 3);
    setDailyGoalMinutes(profile.daily_goal_minutes || 30);
    setDietaryPreference(profile.dietary_preference || 'balanced');
  }, [profile, targets.activity_level, targets.fitness_goal]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfileNutritionSettings(
      {
        age: Math.max(13, Math.min(100, Number(age) || 25)),
        weight_kg: Math.max(25, Math.min(300, Number(weightKg) || 70)),
        height_cm: Math.max(100, Math.min(250, Number(heightCm) || 175)),
        gender,
        activity_level: activityLevel,
        fitness_goal: fitnessGoal,
        exercise_days_per_week: Math.max(0, Math.min(7, Number(exerciseDays) || 0)),
        daily_goal_minutes: Math.max(10, Math.min(240, Number(dailyGoalMinutes) || 30)),
        dietary_preference: dietaryPreference,
        profile_completed: true,
      },
      true
    );
    setEditorOpen(false);
  };

  const remCalories = Math.max(0, targets.daily_calorie_target - todaySummary.calories_kcal);
  const remProtein = Math.max(
    0,
    Math.round((targets.daily_protein_target_g - todaySummary.protein_g) * 10) / 10
  );
  const remCarbs = Math.max(
    0,
    Math.round((targets.daily_carbs_target_g - todaySummary.carbs_g) * 10) / 10
  );
  const remFat = Math.max(
    0,
    Math.round((targets.daily_fat_target_g - todaySummary.total_fat_g) * 10) / 10
  );
  const remFiber = Math.max(
    0,
    Math.round((targets.daily_fiber_target_g - todaySummary.fiber_g) * 10) / 10
  );
  const waterConsumed = todaySummary.water_ml || 0;
  const remWater = Math.max(0, targets.daily_water_target_ml - waterConsumed);

  const cards = [
    {
      label: 'Daily Calories',
      target: `${targets.daily_calorie_target.toLocaleString()} kcal`,
      consumed: `${todaySummary.calories_kcal.toLocaleString()} kcal`,
      remaining: `${remCalories.toLocaleString()} kcal`,
      pct: Math.min(
        100,
        Math.round((todaySummary.calories_kcal / Math.max(1, targets.daily_calorie_target)) * 100)
      ),
      icon: Flame,
      accent: 'from-[#A3E635] to-[#06D6C7]',
      textClass: 'text-[#A3E635]',
    },
    {
      label: 'Daily Protein',
      target: `${targets.daily_protein_target_g} g`,
      consumed: `${todaySummary.protein_g.toFixed(1)} g`,
      remaining: `${remProtein.toFixed(1)} g`,
      pct: Math.min(
        100,
        Math.round((todaySummary.protein_g / Math.max(1, targets.daily_protein_target_g)) * 100)
      ),
      icon: Dumbbell,
      accent: 'from-[#06D6C7] to-[#8B5CF6]',
      textClass: 'text-[#06D6C7]',
    },
    {
      label: 'Daily Carbohydrates',
      target: `${targets.daily_carbs_target_g} g`,
      consumed: `${todaySummary.carbs_g.toFixed(1)} g`,
      remaining: `${remCarbs.toFixed(1)} g`,
      pct: Math.min(
        100,
        Math.round((todaySummary.carbs_g / Math.max(1, targets.daily_carbs_target_g)) * 100)
      ),
      icon: Wheat,
      accent: 'from-[#8B5CF6] to-[#3B82F6]',
      textClass: 'text-[#8B5CF6]',
    },
    {
      label: 'Daily Fat',
      target: `${targets.daily_fat_target_g} g`,
      consumed: `${todaySummary.total_fat_g.toFixed(1)} g`,
      remaining: `${remFat.toFixed(1)} g`,
      pct: Math.min(
        100,
        Math.round((todaySummary.total_fat_g / Math.max(1, targets.daily_fat_target_g)) * 100)
      ),
      icon: Droplets,
      accent: 'from-[#FF6685] to-[#8B5CF6]',
      textClass: 'text-[#FF6685]',
    },
    {
      label: 'Daily Fibre Target',
      target: `${targets.daily_fiber_target_g} g`,
      consumed: `${todaySummary.fiber_g.toFixed(1)} g`,
      remaining: `${remFiber.toFixed(1)} g`,
      pct: Math.min(
        100,
        Math.round((todaySummary.fiber_g / Math.max(1, targets.daily_fiber_target_g)) * 100)
      ),
      icon: Leaf,
      accent: 'from-[#A3E635] to-[#10B981]',
      textClass: 'text-[#A3E635]',
    },
  ];

  const waterPct = Math.min(
    100,
    Math.round((waterConsumed / Math.max(1, targets.daily_water_target_ml)) * 100)
  );

  return (
    <section
      id="daily-nutrition-goals"
      className="rounded-3xl glass-panel border border-[#34415E] p-6 sm:p-8 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#34415E]/80 pb-5">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#06D6C7]/15 border border-[#06D6C7]/40 text-[#06D6C7] text-[11px] font-extrabold uppercase tracking-wider">
            <Target className="w-3.5 h-3.5" />
            <span>Section 4 • Personalized BMR &amp; TDEE Calculator</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] font-heading tracking-tight">
            YOUR DAILY NUTRITION GOALS
          </h2>
          <p className="text-xs sm:text-sm text-[#AAB5CC]">
            {targets.methodology_note}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {targets.bmr_kcal !== null && targets.tdee_kcal !== null && (
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#101629]/85 border border-[#34415E] text-xs">
              <div>
                <span className="block text-[10px] text-[#AAB5CC]">Est. BMR</span>
                <strong className="text-[#F8FAFC]">{targets.bmr_kcal} kcal</strong>
              </div>
              <div className="h-6 w-px bg-[#34415E]" />
              <div>
                <span className="block text-[10px] text-[#AAB5CC]">Est. TDEE</span>
                <strong className="text-[#06D6C7]">{targets.tdee_kcal} kcal</strong>
              </div>
              <div className="h-6 w-px bg-[#34415E]" />
              <div>
                <span className="block text-[10px] text-[#AAB5CC]">Goal</span>
                <strong className="text-[#A3E635]">{targets.goal_label}</strong>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={() => setEditorOpen((prev) => !prev)}
            className="px-4 py-2.5 rounded-xl bg-[#151F35] hover:bg-[#202D49] border border-[#06D6C7]/45 text-[#06D6C7] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>{editorOpen ? 'Hide Profile Editor' : 'Edit Goal & Profile'}</span>
          </button>
        </div>
      </div>

      {/* Missing essential profile info prompt */}
      {!targets.has_complete_profile && (
        <div className="p-4 rounded-2xl bg-amber-950/35 border border-amber-500/45 flex items-start gap-3 text-xs text-amber-200">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong className="block text-sm text-amber-300">
              Complete Your Profile for Accurate Nutrition Targets
            </strong>
            <p className="mt-0.5 text-amber-200/90">
              Essential profile fields missing or incomplete ({targets.missing_fields.join(', ')}).
              Enter your Age, Weight, Height, Activity Level, and Fitness Goal below to calculate
              your personalized daily calorie and macro requirements.
            </p>
          </div>
        </div>
      )}

      {/* Expandable Profile & Goal Calculator Form */}
      {editorOpen && (
        <form
          onSubmit={handleSave}
          className="p-5 sm:p-6 rounded-2xl bg-[#101629]/85 border border-[#8B5CF6]/40 space-y-4 animate-fadeInUp"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#F8FAFC] uppercase tracking-wider">
              Personal Profile &amp; Goal Parameters
            </h3>
            <span className="text-[11px] text-[#AAB5CC]">
              Syncs with your athlete profile
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[#AAB5CC]">Age (years)</label>
              <input
                type="number"
                min={13}
                max={100}
                required
                value={age}
                onChange={(e) => setAge(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[#151F35] border border-[#34415E] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#06D6C7]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[#AAB5CC]">Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                min={25}
                max={300}
                required
                value={weightKg}
                onChange={(e) => setWeightKg(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[#151F35] border border-[#34415E] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#06D6C7]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[#AAB5CC]">Height (cm)</label>
              <input
                type="number"
                min={100}
                max={250}
                required
                value={heightCm}
                onChange={(e) => setHeightCm(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[#151F35] border border-[#34415E] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#06D6C7]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[#AAB5CC]">Sex (for BMR)</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as 'male' | 'female' | 'other')}
                className="w-full px-3 py-2 rounded-xl bg-[#151F35] border border-[#34415E] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#06D6C7]"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other / Neutral</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[#AAB5CC]">Fitness Goal</label>
              <select
                value={fitnessGoal}
                onChange={(e) => setFitnessGoal(e.target.value as FitnessGoalType)}
                className="w-full px-3 py-2 rounded-xl bg-[#151F35] border border-[#34415E] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#06D6C7]"
              >
                {(Object.keys(FITNESS_GOAL_META) as FitnessGoalType[]).map((g) => (
                  <option key={g} value={g}>
                    {FITNESS_GOAL_META[g].label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[#AAB5CC]">Activity Level</label>
              <select
                value={activityLevel}
                onChange={(e) => setActivityLevel(e.target.value as ActivityLevel)}
                className="w-full px-3 py-2 rounded-xl bg-[#151F35] border border-[#34415E] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#06D6C7]"
              >
                {(Object.keys(ACTIVITY_MULTIPLIERS) as ActivityLevel[]).map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {ACTIVITY_MULTIPLIERS[lvl].label} ({ACTIVITY_MULTIPLIERS[lvl].description})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[#AAB5CC]">
                Exercise Habits (Days/Wk &amp; Mins)
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={0}
                  max={7}
                  value={exerciseDays}
                  onChange={(e) => setExerciseDays(Number(e.target.value))}
                  title="Exercise days per week"
                  className="w-1/2 px-3 py-2 rounded-xl bg-[#151F35] border border-[#34415E] text-sm text-[#F8FAFC]"
                />
                <input
                  type="number"
                  min={10}
                  max={240}
                  value={dailyGoalMinutes}
                  onChange={(e) => setDailyGoalMinutes(Number(e.target.value))}
                  title="Daily workout minutes"
                  className="w-1/2 px-3 py-2 rounded-xl bg-[#151F35] border border-[#34415E] text-sm text-[#F8FAFC]"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[#AAB5CC]">Diet Preference</label>
              <select
                value={dietaryPreference}
                onChange={(e) => setDietaryPreference(e.target.value as DietaryPreference)}
                className="w-full px-3 py-2 rounded-xl bg-[#151F35] border border-[#34415E] text-sm text-[#F8FAFC] focus:outline-none focus:border-[#06D6C7]"
              >
                <option value="balanced">Balanced (All Foods)</option>
                <option value="eggetarian">Eggetarian</option>
                <option value="vegetarian">Vegetarian</option>
                <option value="vegan">Vegan</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() =>
                onSaveProfileNutritionSettings(
                  { daily_calorie_goal: undefined, daily_protein_goal: undefined },
                  true
                )
              }
              className="px-3.5 py-2 rounded-xl bg-[#151F35] border border-[#34415E] text-xs font-semibold text-[#AAB5CC] hover:text-[#F8FAFC] inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Custom Overrides</span>
            </button>

            <button
              type="submit"
              className="btn-neon-primary px-6 py-2.5 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Save &amp; Calculate Daily Targets</span>
            </button>
          </div>
        </form>
      )}

      {/* Target / Consumed / Remaining Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="p-5 rounded-2xl bg-[#151F35]/90 border border-[#34415E] hover:border-[#06D6C7]/50 transition-all space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className={`text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 ${card.textClass}`}>
                  <Icon className="w-4 h-4" />
                  {card.label}
                </span>
                <span className="text-xs font-bold text-[#F8FAFC]">{card.pct}%</span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs pt-1">
                <div className="p-2 rounded-xl bg-[#101629]/90 border border-[#34415E]/60">
                  <span className="block text-[10px] text-[#AAB5CC]">Target</span>
                  <strong className="text-[#F8FAFC] font-bold">{card.target}</strong>
                </div>
                <div className="p-2 rounded-xl bg-[#101629]/90 border border-[#34415E]/60">
                  <span className="block text-[10px] text-[#AAB5CC]">Consumed</span>
                  <strong className={card.textClass}>{card.consumed}</strong>
                </div>
                <div className="p-2 rounded-xl bg-[#101629]/90 border border-[#34415E]/60">
                  <span className="block text-[10px] text-[#AAB5CC]">Remaining</span>
                  <strong className="text-[#A3E635]">{card.remaining}</strong>
                </div>
              </div>

              <div className="w-full h-2.5 rounded-full bg-[#101629] overflow-hidden border border-[#34415E]/60">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${card.accent} transition-all duration-500`}
                  style={{ width: `${card.pct}%` }}
                />
              </div>
            </div>
          );
        })}

        {/* Daily Water Intake Goal Card */}
        <div className="p-5 rounded-2xl bg-[#151F35]/90 border border-[#34415E] hover:border-[#06D6C7]/50 transition-all space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
              <GlassWater className="w-4 h-4 text-[#06D6C7]" />
              Daily Water Goal
            </span>
            <span className="text-xs font-bold text-[#F8FAFC]">{waterPct}%</span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs pt-1">
            <div className="p-2 rounded-xl bg-[#101629]/90 border border-[#34415E]/60">
              <span className="block text-[10px] text-[#AAB5CC]">Target</span>
              <strong className="text-[#F8FAFC]">
                {(targets.daily_water_target_ml / 1000).toFixed(1)} L
              </strong>
            </div>
            <div className="p-2 rounded-xl bg-[#101629]/90 border border-[#34415E]/60">
              <span className="block text-[10px] text-[#AAB5CC]">Consumed</span>
              <strong className="text-[#06D6C7]">{waterConsumed} ml</strong>
            </div>
            <div className="p-2 rounded-xl bg-[#101629]/90 border border-[#34415E]/60">
              <span className="block text-[10px] text-[#AAB5CC]">Remaining</span>
              <strong className="text-[#A3E635]">{remWater} ml</strong>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex-1 h-2.5 rounded-full bg-[#101629] overflow-hidden border border-[#34415E]/60">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 to-[#06D6C7] transition-all duration-500"
                style={{ width: `${waterPct}%` }}
              />
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onAdjustWaterMl(-250)}
                className="px-2 py-1 rounded-lg bg-[#101629] border border-[#34415E] text-[10px] font-bold text-[#AAB5CC] hover:text-[#F8FAFC]"
              >
                -250
              </button>
              <button
                type="button"
                onClick={() => onAdjustWaterMl(250)}
                className="px-2 py-1 rounded-lg bg-[#06D6C7]/20 border border-[#06D6C7]/45 text-[10px] font-extrabold text-[#06D6C7]"
              >
                +250 ml
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Evidence-based non-medical disclaimer */}
      <p className="text-[11px] text-[#AAB5CC] flex items-center gap-1.5 pt-1">
        <Info className="w-3.5 h-3.5 text-[#06D6C7] shrink-0" />
        <span>{targets.disclaimer}</span>
      </p>
    </section>
  );
}
