// ==========================================
// DATA MODELS & TYPES
// Home Workout - Smart Fitness Management (SDG 3)
// ==========================================

export type FitnessDifficulty = 'beginner' | 'intermediate' | 'advanced';
export type WorkoutIntensity = 'low' | 'medium' | 'high';
export type CategorySlug = 'upper-body' | 'core' | 'lower-body' | 'cardio' | 'full-body';
export type UserRole = 'user' | 'admin';

export type ActivityLevel =
  | 'sedentary'
  | 'light'
  | 'moderate'
  | 'active'
  | 'very_active';

export type FitnessGoalType =
  | 'weight_loss'
  | 'muscle_building'
  | 'weight_maintenance'
  | 'general_fitness';

export type DietaryPreference =
  | 'balanced'
  | 'vegetarian'
  | 'eggetarian'
  | 'vegan';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role?: UserRole;
  avatar_url?: string | null;
  weight_kg: number;
  height_cm: number;
  age?: number;
  gender?: 'male' | 'female' | 'other';
  daily_calorie_goal?: number;
  daily_protein_goal?: number;
  daily_carbs_goal?: number;
  daily_fat_goal?: number;
  daily_fiber_goal?: number;
  daily_water_goal_ml?: number;
  activity_level?: ActivityLevel;
  fitness_goal?: FitnessGoalType;
  exercise_days_per_week?: number;
  dietary_preference?: DietaryPreference;
  fitness_level: FitnessDifficulty;
  daily_goal_minutes: number;
  current_streak: number;
  last_workout_date?: string | null;
  total_calories_burned: number;
  total_workouts: number;
  total_active_seconds: number;
  profile_completed?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface ExerciseCategory {
  id: string;
  name: string;
  slug: CategorySlug | string;
  description: string;
  icon_name: string;
  color_code: string;
  target_area: string;
  exercise_count?: number;
}

export interface Exercise {
  id: string;
  category_id: string;
  category?: ExerciseCategory;
  name: string;
  slug: string;
  description: string;
  difficulty: FitnessDifficulty;
  target_muscles: string[];
  met_multiplier: number;
  recommended_reps: number;
  recommended_sets: number;
  recommended_duration_seconds: number;
  instructions: string[];
  form_tips: string[];
  calories_per_minute_est: number;
  image_url?: string;
  video_url?: string;
  thumbnail_url?: string;
  sdg_alignment_note?: string;
  created_at?: string;
}

export interface ProgressLog {
  id: string;
  user_id: string;
  exercise_id?: string | null;
  exercise_name: string;
  category_id?: string | null;
  category_name?: string | null;
  duration_seconds: number;
  calories_burned: number;
  sets_completed: number;
  reps_completed: number;
  intensity_level: WorkoutIntensity;
  notes?: string | null;
  completed_at: string;
  created_at?: string;
}

export interface DailyActivityStat {
  date: string; // YYYY-MM-DD
  day_label: string; // Mon, Tue, etc.
  minutes: number;
  calories: number;
  workout_count: number;
}

export interface CategoryBreakdownStat {
  category_id: string;
  category_name: string;
  color_code: string;
  count: number;
  percentage: number;
  calories: number;
}

export interface DashboardStats {
  today_minutes: number;
  today_calories: number;
  daily_goal_minutes: number;
  daily_goal_progress_pct: number;
  current_streak: number;
  total_workouts: number;
  total_active_minutes: number;
  total_calories_burned: number;
  weekly_activity: DailyActivityStat[];
  activity_4_weeks: DailyActivityStat[];
  activity_12_months: DailyActivityStat[];
  category_distribution: CategoryBreakdownStat[];
  recent_logs: ProgressLog[];
}

export interface ActiveWorkoutSessionState {
  exercise: Exercise;
  currentSet: number;
  targetSets: number;
  targetReps: number;
  elapsedSeconds: number;
  isActive: boolean;
  isPaused: boolean;
  isResting: boolean;
  restSecondsLeft: number;
  intensity: WorkoutIntensity;
  caloriesBurned: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface AuthSessionUser {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
}

export interface SiteSettings {
  site_name: string;
  allow_public_signup: boolean;
  default_daily_calorie_goal: number;
  default_daily_protein_goal: number;
  maintenance_banner: string;
  notify_on_new_user?: boolean;
  notify_on_failed_login?: boolean;
  updated_at: string;
}

export type AnalyticsRange = 'today' | '7d' | '30d' | '12m';
export type AnalyticsEventType =
  | 'page_view'
  | 'login'
  | 'register'
  | 'workout'
  | 'food_scan';

export interface AdminAuditLogEntry {
  id: string;
  action: string;
  admin_email: string;
  target?: string | null;
  status: 'success' | 'failed' | 'blocked';
  details?: string | null;
  created_at: string;
}

// ==========================================
// AI FOOD SCANNER & NUTRITION ANALYZER TYPES
// ==========================================

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export interface Macronutrients {
  calories_kcal: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  total_fat_g: number | null;
  saturated_fat_g: number | null;
  trans_fat_g?: number | null;
  monounsaturated_fat_g?: number | null;
  polyunsaturated_fat_g?: number | null;
  fiber_g: number | null;
  sugar_g: number | null;
  added_sugar_g?: number | null;
  net_carbs_g?: number | null;
}

export interface Micronutrients {
  calcium_mg: number | null;
  iron_mg: number | null;
  magnesium_mg: number | null;
  potassium_mg: number | null;
  sodium_mg: number | null;
  zinc_mg: number | null;
  phosphorus_mg: number | null;
  selenium_mcg?: number | null;
  copper_mg?: number | null;
  manganese_mg?: number | null;
}

export interface Vitamins {
  vitamin_a_mcg: number | null;
  vitamin_b1_mg: number | null;
  vitamin_b2_mg: number | null;
  vitamin_b3_mg: number | null;
  vitamin_b5_mg?: number | null;
  vitamin_b6_mg: number | null;
  vitamin_b9_mcg?: number | null;
  vitamin_b12_mcg: number | null;
  vitamin_c_mg: number | null;
  vitamin_d_mcg: number | null;
  vitamin_e_mg: number | null;
  vitamin_k_mcg: number | null;
}

export interface OtherNutrients {
  cholesterol_mg: number | null;
  omega_3_g: number | null;
  omega_6_g: number | null;
}

export interface NutrientBreakdown {
  macronutrients: Macronutrients;
  micronutrients: Micronutrients;
  vitamins: Vitamins;
  other_nutrients?: OtherNutrients;
}

export interface RecognizedFoodItem {
  name: string;
  usda_search_query: string;
  estimated_portion_label: string;
  estimated_weight_grams: number;
  possible_ingredients: string[];
  cooking_method?: string | null;
  confidence: number;
}

export interface MatchedFoodItemNutrition {
  item_name: string;
  matched_food_name: string | null;
  portion_label: string;
  weight_grams: number;
  possible_ingredients: string[];
  cooking_method?: string | null;
  confidence: number;
  data_source: string;
  fdc_id?: number | null;
  per_100g: NutrientBreakdown | null;
  scaled: NutrientBreakdown | null;
}

export interface FoodCoachQaSummary {
  is_high_protein: string;
  calories_summary: string;
  sugar_summary: string;
  is_high_carbs: string;
  fat_summary: string;
  vitamins_minerals_summary: string;
  goal_suitability: string;
}

export interface FoodCoachRecommendations {
  beneficial_nutrients: string[];
  excessive_nutrients: string[];
  eat_more_of: string[];
  consume_less_of: string[];
  healthier_alternatives: string[];
  protein_boosters: string[];
  calorie_suggestions?: string[];
  qa?: FoodCoachQaSummary;
  summary_note: string;
  disclaimer: string;
}

export interface FoodAnalysisResult {
  id: string;
  status: 'analyzed' | 'needs_confirmation';
  meal_title: string;
  total_weight_grams: number;
  overall_confidence: number;
  cooking_methods: string[];
  clarification_question?: string | null;
  recognized_items: RecognizedFoodItem[];
  item_breakdowns: MatchedFoodItemNutrition[];
  totals: NutrientBreakdown;
  per_100g_totals: NutrientBreakdown;
  nutrition_sources: string[];
  coach: FoodCoachRecommendations | null;
  is_estimate_label: string;
  analyzed_at: string;
}

export interface FoodScanRecord {
  id: string;
  user_id: string;
  image_thumbnail?: string | null;
  analysis: FoodAnalysisResult;
  created_at: string;
}

export interface FoodLogEntry {
  id: string;
  user_id: string;
  meal_type: MealType;
  food_name: string;
  portion_label: string;
  base_weight_grams: number;
  weight_grams: number;
  portion_multiplier: number;
  totals: NutrientBreakdown;
  per_100g: NutrientBreakdown;
  item_breakdowns: MatchedFoodItemNutrition[];
  nutrition_sources: string[];
  image_thumbnail?: string | null;
  client_scan_key?: string;
  logged_at: string;
  created_at: string;
}

export interface WaterIntakeEntry {
  id: string;
  user_id: string;
  date: string; // YYYY-MM-DD
  amount_ml: number;
  logged_at: string;
}

export interface PersonalizedDailyTargets {
  has_complete_profile: boolean;
  missing_fields: string[];
  bmr_kcal: number | null;
  tdee_kcal: number | null;
  daily_calorie_target: number;
  daily_protein_target_g: number;
  daily_carbs_target_g: number;
  daily_fat_target_g: number;
  daily_fiber_target_g: number;
  daily_water_target_ml: number;
  fitness_goal: FitnessGoalType;
  activity_level: ActivityLevel;
  goal_label: string;
  methodology_note: string;
  disclaimer: string;
}

export interface DailyNutritionSummary {
  date: string;
  calories_kcal: number;
  protein_g: number;
  carbs_g: number;
  total_fat_g: number;
  saturated_fat_g: number;
  fiber_g: number;
  sugar_g: number;
  water_ml?: number;
  daily_calorie_target: number;
  daily_protein_target: number;
  daily_carbs_target: number;
  daily_fat_target: number;
  daily_fiber_target?: number;
  daily_water_target_ml?: number;
  entries_count: number;
}

export interface WeeklyNutritionDay {
  date: string;
  day_label: string;
  calories_kcal: number;
  protein_g: number;
  carbs_g: number;
  total_fat_g: number;
  entries_count: number;
}
