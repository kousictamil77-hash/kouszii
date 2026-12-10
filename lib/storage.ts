// ==========================================
// CLIENT DATA STORAGE & SYNC LAYER
// Seamless fallback between Supabase and Local Demo Storage
// ==========================================

import {
  ProgressLog,
  UserProfile,
  Exercise,
  DashboardStats,
  CategoryBreakdownStat,
  DailyActivityStat,
  FoodLogEntry,
  FoodScanRecord,
  DailyNutritionSummary,
  WeeklyNutritionDay,
  MealType,
  PersonalizedDailyTargets,
  WaterIntakeEntry,
} from './types';
import { DEMO_PROGRESS_LOGS, DEMO_USER_PROFILE, INITIAL_CATEGORIES, INITIAL_EXERCISES } from './mockData';
import { calculateWorkoutStreak } from './calculations';
import { scaleNutrientBreakdown } from './nutrition/scaling';
import { calculatePersonalizedDailyTargets } from './nutrition/requirements';

const CURRENT_USER_KEY = 'hw_current_user_email_v2';
const LOGS_KEY = 'hw_smart_fitness_logs_v1';
const PROFILE_KEY = 'hw_smart_fitness_profile_v1';
const FOOD_LOGS_KEY = 'hw_smart_fitness_food_logs_v1';
const FOOD_SCANS_KEY = 'hw_smart_fitness_food_scans_v1';
const USER_CHANGED_EVENT = 'hw-user-changed';

function createEmptyProfile(email: string = '', fullName: string = ''): UserProfile {
  return {
    id: `user-${Date.now()}`,
    email,
    full_name: fullName,
    avatar_url: null,
    weight_kg: 70,
    height_cm: 175,
    age: 25,
    gender: 'male',
    fitness_level: 'beginner',
    daily_goal_minutes: 30,
    daily_calorie_goal: 2000,
    daily_protein_goal: 90,
    current_streak: 0,
    last_workout_date: null,
    total_calories_burned: 0,
    total_workouts: 0,
    total_active_seconds: 0,
    profile_completed: false,
    created_at: new Date().toISOString(),
  };
}

function notifyUserChanged(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(USER_CHANGED_EVENT));
  }
}

export const LocalStore = {
  // Get active user email if any
  getCurrentUserEmail(): string | null {
    if (typeof window === 'undefined') return null;
    try {
      return localStorage.getItem(CURRENT_USER_KEY);
    } catch {
      return null;
    }
  },

  hasActiveUser(): boolean {
    return Boolean(this.getCurrentUserEmail());
  },

  isProfileSetupCompleted(): boolean {
    if (typeof window === 'undefined') return false;
    if (!this.hasActiveUser()) return false;
    return Boolean(this.getProfile().profile_completed);
  },

  // Set active user and initialize clean profile if new user
  setCurrentUser(email: string | null, fullName?: string | null, isSignUp: boolean = false): void {
    if (typeof window === 'undefined') return;
    try {
      if (!email) {
        localStorage.removeItem(CURRENT_USER_KEY);
        localStorage.removeItem(PROFILE_KEY);
        localStorage.removeItem(LOGS_KEY);
        localStorage.removeItem(FOOD_LOGS_KEY);
        localStorage.removeItem(FOOD_SCANS_KEY);
        notifyUserChanged();
        return;
      }

      const cleanEmail = email.toLowerCase().trim();
      localStorage.setItem(CURRENT_USER_KEY, cleanEmail);

      const userProfileKey = `hw_profile_v2_${cleanEmail}`;
      const userLogsKey = `hw_logs_v2_${cleanEmail}`;

      const existingProfile = localStorage.getItem(userProfileKey);

      if (!existingProfile || isSignUp) {
        const name = fullName?.trim() || cleanEmail.split('@')[0];
        const freshProfile = createEmptyProfile(cleanEmail, name);

        localStorage.setItem(userProfileKey, JSON.stringify(freshProfile));
        localStorage.setItem(userLogsKey, JSON.stringify([]));

        // Sync legacy keys
        localStorage.setItem(PROFILE_KEY, JSON.stringify(freshProfile));
        localStorage.setItem(LOGS_KEY, JSON.stringify([]));
      } else {
        // Restore existing user profile to active legacy keys
        const profileObj: UserProfile = JSON.parse(existingProfile);
        if (!profileObj.full_name && fullName?.trim()) {
          profileObj.full_name = fullName.trim();
          localStorage.setItem(userProfileKey, JSON.stringify(profileObj));
        }
        localStorage.setItem(PROFILE_KEY, JSON.stringify(profileObj));

        const userLogs = localStorage.getItem(userLogsKey);
        if (userLogs) {
          localStorage.setItem(LOGS_KEY, JSON.stringify(JSON.parse(userLogs)));
        } else {
          localStorage.setItem(userLogsKey, JSON.stringify([]));
          localStorage.setItem(LOGS_KEY, JSON.stringify([]));
        }
      }

      notifyUserChanged();
    } catch {}
  },

  // Get Profile
  getProfile(): UserProfile {
    if (typeof window === 'undefined') return DEMO_USER_PROFILE;
    try {
      const activeEmail = this.getCurrentUserEmail();
      if (activeEmail) {
        const userProfileKey = `hw_profile_v2_${activeEmail.toLowerCase().trim()}`;
        const storedUser = localStorage.getItem(userProfileKey);
        if (storedUser) return JSON.parse(storedUser);
        return createEmptyProfile(activeEmail, activeEmail.split('@')[0]);
      }

      return createEmptyProfile('', '');
    } catch {}
    return createEmptyProfile('', '');
  },

  // Save Profile
  saveProfile(profile: UserProfile): void {
    if (typeof window === 'undefined') return;
    try {
      const { role: _ignoredRole, ...safeProfile } = profile;
      const activeEmail = this.getCurrentUserEmail() || safeProfile.email;
      if (activeEmail) {
        const cleanEmail = activeEmail.toLowerCase().trim();
        const normalizedProfile: UserProfile = {
          ...safeProfile,
          email: cleanEmail,
          role: 'user',
        };
        const userProfileKey = `hw_profile_v2_${cleanEmail}`;
        localStorage.setItem(userProfileKey, JSON.stringify(normalizedProfile));
        localStorage.setItem(CURRENT_USER_KEY, cleanEmail);
        localStorage.setItem(PROFILE_KEY, JSON.stringify(normalizedProfile));
      } else {
        localStorage.setItem(PROFILE_KEY, JSON.stringify({ ...safeProfile, role: 'user' }));
      }
      notifyUserChanged();
    } catch {}
  },

  // Get all logs
  getLogs(): ProgressLog[] {
    if (typeof window === 'undefined') return DEMO_PROGRESS_LOGS;
    try {
      const activeEmail = this.getCurrentUserEmail();
      if (activeEmail) {
        const userLogsKey = `hw_logs_v2_${activeEmail.toLowerCase().trim()}`;
        const storedUserLogs = localStorage.getItem(userLogsKey);
        if (storedUserLogs) {
          return JSON.parse(storedUserLogs);
        }
        return [];
      }

      return [];
    } catch {
      return [];
    }
  },

  // Save logs helper
  saveLogs(logs: ProgressLog[]): void {
    if (typeof window === 'undefined') return;
    try {
      const activeEmail = this.getCurrentUserEmail();
      if (activeEmail) {
        const userLogsKey = `hw_logs_v2_${activeEmail.toLowerCase().trim()}`;
        localStorage.setItem(userLogsKey, JSON.stringify(logs));
      }
      localStorage.setItem(LOGS_KEY, JSON.stringify(logs));
    } catch {}
  },

  // Add new workout log
  addLog(newLog: Omit<ProgressLog, 'id' | 'created_at'>): ProgressLog {
    const logs = this.getLogs();
    const createdLog: ProgressLog = {
      ...newLog,
      id: `log-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      created_at: new Date().toISOString(),
    };

    const updatedLogs = [createdLog, ...logs];
    this.saveLogs(updatedLogs);

    // Auto-update profile stats
    const profile = this.getProfile();
    const allDates = updatedLogs.map((l) => l.completed_at);
    const newStreak = calculateWorkoutStreak(allDates);

    const updatedProfile: UserProfile = {
      ...profile,
      total_workouts: (profile.total_workouts || 0) + 1,
      total_calories_burned: Math.round(((profile.total_calories_burned || 0) + createdLog.calories_burned) * 10) / 10,
      total_active_seconds: (profile.total_active_seconds || 0) + createdLog.duration_seconds,
      current_streak: newStreak,
      last_workout_date: new Date(createdLog.completed_at).toISOString().split('T')[0],
      updated_at: new Date().toISOString(),
    };

    this.saveProfile(updatedProfile);
    return createdLog;
  },

  // Delete workout log
  deleteLog(id: string): boolean {
    const logs = this.getLogs();
    const target = logs.find((l) => l.id === id);
    if (!target) return false;

    const filtered = logs.filter((l) => l.id !== id);
    this.saveLogs(filtered);

    // Update profile
    const profile = this.getProfile();
    const allDates = filtered.map((l) => l.completed_at);
    const newStreak = calculateWorkoutStreak(allDates);

    const updatedProfile: UserProfile = {
      ...profile,
      total_workouts: Math.max(0, (profile.total_workouts || 0) - 1),
      total_calories_burned: Math.max(0, Math.round(((profile.total_calories_burned || 0) - target.calories_burned) * 10) / 10),
      total_active_seconds: Math.max(0, (profile.total_active_seconds || 0) - target.duration_seconds),
      current_streak: newStreak,
      updated_at: new Date().toISOString(),
    };

    this.saveProfile(updatedProfile);
    return true;
  },

  // Compute Dashboard Statistics
  getDashboardStats(): DashboardStats {
    const profile = this.getProfile();
    const logs = this.getLogs();

    const todayStr = new Date().toISOString().split('T')[0];
    const todayLogs = logs.filter((l) => {
      try {
        return new Date(l.completed_at).toISOString().split('T')[0] === todayStr;
      } catch {
        return false;
      }
    });

    const todayMinutes = Math.round(todayLogs.reduce((acc, l) => acc + l.duration_seconds, 0) / 60);
    const todayCalories = Math.round(todayLogs.reduce((acc, l) => acc + l.calories_burned, 0) * 10) / 10;
    const dailyGoalProgress = Math.min(100, Math.round((todayMinutes / (profile.daily_goal_minutes || 30)) * 100));

    // Calculate Last 7 Days Activity
    const weeklyActivity: DailyActivityStat[] = [];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayLogs = logs.filter((l) => {
        try {
          return new Date(l.completed_at).toISOString().split('T')[0] === dateStr;
        } catch {
          return false;
        }
      });

      const dayMins = Math.round(dayLogs.reduce((acc, l) => acc + l.duration_seconds, 0) / 60);
      const dayCals = Math.round(dayLogs.reduce((acc, l) => acc + l.calories_burned, 0));

      weeklyActivity.push({
        date: dateStr,
        day_label: dayNames[d.getDay()],
        minutes: dayMins,
        calories: dayCals,
        workout_count: dayLogs.length,
      });
    }

    // Calculate Last 4 Weeks
    const activity_4_weeks: DailyActivityStat[] = [];
    for (let i = 3; i >= 0; i--) {
      const endDate = new Date();
      endDate.setDate(endDate.getDate() - i * 7);
      
      const startDate = new Date(endDate);
      startDate.setDate(startDate.getDate() - 6);

      const weekLogs = logs.filter(l => {
        try {
          const logDate = new Date(l.completed_at);
          startDate.setHours(0,0,0,0);
          endDate.setHours(23,59,59,999);
          return logDate >= startDate && logDate <= endDate;
        } catch { return false; }
      });

      let label = i === 0 ? 'This Wk' : i === 1 ? 'Last Wk' : `${i} Wks Ago`;
      activity_4_weeks.push({
        date: startDate.toISOString().split('T')[0],
        day_label: label,
        minutes: Math.round(weekLogs.reduce((acc, l) => acc + l.duration_seconds, 0) / 60),
        calories: Math.round(weekLogs.reduce((acc, l) => acc + l.calories_burned, 0)),
        workout_count: weekLogs.length
      });
    }

    // Calculate Last 12 Months
    const activity_12_months: DailyActivityStat[] = [];
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    for (let i = 11; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const month = d.getMonth();
      const year = d.getFullYear();

      const monthLogs = logs.filter(l => {
        try {
          const logDate = new Date(l.completed_at);
          return logDate.getMonth() === month && logDate.getFullYear() === year;
        } catch { return false; }
      });

      activity_12_months.push({
        date: `${year}-${month + 1}`,
        day_label: monthNames[month],
        minutes: Math.round(monthLogs.reduce((acc, l) => acc + l.duration_seconds, 0) / 60),
        calories: Math.round(monthLogs.reduce((acc, l) => acc + l.calories_burned, 0)),
        workout_count: monthLogs.length
      });
    }

    // Category breakdown
    const catMap: Record<string, { count: number; calories: number; name: string; color: string }> = {};

    INITIAL_CATEGORIES.forEach((cat) => {
      catMap[cat.id] = {
        count: 0,
        calories: 0,
        name: cat.name,
        color: cat.color_code,
      };
    });

    logs.forEach((log) => {
      const catId = log.category_id || 'c0000000-0000-0000-0000-000000000001';
      if (catMap[catId]) {
        catMap[catId].count += 1;
        catMap[catId].calories += log.calories_burned;
      }
    });

    const totalLogCount = logs.length || 1;
    const category_distribution: CategoryBreakdownStat[] = Object.entries(catMap).map(([id, info]) => ({
      category_id: id,
      category_name: info.name,
      color_code: info.color,
      count: info.count,
      calories: Math.round(info.calories),
      percentage: Math.round((info.count / totalLogCount) * 100),
    }));

    return {
      today_minutes: todayMinutes,
      today_calories: todayCalories,
      daily_goal_minutes: profile.daily_goal_minutes || 30,
      daily_goal_progress_pct: dailyGoalProgress,
      current_streak: profile.current_streak || 0,
      total_workouts: profile.total_workouts || logs.length,
      total_active_minutes: Math.round((profile.total_active_seconds || 0) / 60),
      total_calories_burned: profile.total_calories_burned || 0,
      weekly_activity: weeklyActivity,
      activity_4_weeks: activity_4_weeks,
      activity_12_months: activity_12_months,
      category_distribution: category_distribution,
      recent_logs: logs.slice(0, 10),
    };
  },

  // ==========================================
  // AI FOOD SCANNER & NUTRITION STORAGE
  // ==========================================

  getFoodLogs(): FoodLogEntry[] {
    if (typeof window === 'undefined') return [];
    try {
      const activeEmail = this.getCurrentUserEmail();
      if (activeEmail) {
        const key = `hw_food_logs_v2_${activeEmail.toLowerCase().trim()}`;
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : [];
      }
      const raw = localStorage.getItem(FOOD_LOGS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  saveFoodLogs(logs: FoodLogEntry[]): void {
    if (typeof window === 'undefined') return;
    try {
      const activeEmail = this.getCurrentUserEmail();
      if (activeEmail) {
        const key = `hw_food_logs_v2_${activeEmail.toLowerCase().trim()}`;
        localStorage.setItem(key, JSON.stringify(logs));
      }
      localStorage.setItem(FOOD_LOGS_KEY, JSON.stringify(logs));
      notifyUserChanged();
    } catch {}
  },

  addFoodLog(
    entry: Omit<FoodLogEntry, 'id' | 'created_at' | 'user_id'> & { id?: string; user_id?: string }
  ): FoodLogEntry {
    const profile = this.getProfile();
    const logs = this.getFoodLogs();

    // Prevent duplicate food entries from double-clicks on the same scan key
    if (entry.client_scan_key) {
      const existing = logs.find((l) => l.client_scan_key === entry.client_scan_key);
      if (existing) return existing;
    }

    const created: FoodLogEntry = {
      ...entry,
      id: entry.id || `food-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      user_id: entry.user_id || profile.id || 'local-user',
      created_at: new Date().toISOString(),
    };
    this.saveFoodLogs([created, ...logs.filter((l) => l.id !== created.id)]);
    return created;
  },

  updateFoodLogPortion(id: string, newWeightGrams: number, mealType?: MealType): FoodLogEntry | null {
    const logs = this.getFoodLogs();
    const target = logs.find((l) => l.id === id);
    if (!target || !Number.isFinite(newWeightGrams) || newWeightGrams <= 0) return null;

    const baseGrams = target.base_weight_grams > 0 ? target.base_weight_grams : target.weight_grams || 100;
    const newMultiplier = Math.round((newWeightGrams / baseGrams) * 100) / 100;
    const per100g = target.per_100g;
    const recalculatedTotals = scaleNutrientBreakdown(per100g, newWeightGrams / 100);

    const updatedEntry: FoodLogEntry = {
      ...target,
      meal_type: mealType || target.meal_type,
      portion_label: `${Math.round(newWeightGrams)} g`,
      weight_grams: Math.round(newWeightGrams),
      portion_multiplier: newMultiplier,
      totals: recalculatedTotals,
    };

    const nextLogs = logs.map((l) => (l.id === id ? updatedEntry : l));
    this.saveFoodLogs(nextLogs);
    return updatedEntry;
  },

  deleteFoodLog(id: string): boolean {
    const logs = this.getFoodLogs();
    const nextLogs = logs.filter((l) => l.id !== id);
    if (nextLogs.length === logs.length) return false;
    this.saveFoodLogs(nextLogs);
    return true;
  },

  getRecentFoodScans(): FoodScanRecord[] {
    if (typeof window === 'undefined') return [];
    try {
      const activeEmail = this.getCurrentUserEmail();
      if (activeEmail) {
        const key = `hw_food_scans_v2_${activeEmail.toLowerCase().trim()}`;
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : [];
      }
      const raw = localStorage.getItem(FOOD_SCANS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  addRecentFoodScan(record: FoodScanRecord): void {
    if (typeof window === 'undefined') return;
    try {
      const current = this.getRecentFoodScans();
      const updated = [record, ...current.filter((r) => r.id !== record.id)].slice(0, 12);
      const activeEmail = this.getCurrentUserEmail();
      if (activeEmail) {
        const key = `hw_food_scans_v2_${activeEmail.toLowerCase().trim()}`;
        localStorage.setItem(key, JSON.stringify(updated));
      }
      localStorage.setItem(FOOD_SCANS_KEY, JSON.stringify(updated));
      notifyUserChanged();
    } catch {}
  },

  getPersonalizedDailyTargets(): PersonalizedDailyTargets {
    const profile = this.getProfile();
    const customProt =
      typeof profile.daily_protein_goal === 'number' && profile.daily_protein_goal > 0 && profile.daily_protein_goal !== 90;
    const customCal =
      typeof profile.daily_calorie_goal === 'number' && profile.daily_calorie_goal >= 800 && profile.daily_calorie_goal !== 2000;
    return calculatePersonalizedDailyTargets(profile, {
      respectCustomProtein: customProt,
      respectCustomCalories: customCal,
    });
  },

  getWaterEntries(dateStr?: string): WaterIntakeEntry[] {
    if (typeof window === 'undefined') return [];
    try {
      const activeEmail = this.getCurrentUserEmail() || 'guest';
      const raw = localStorage.getItem(`hw_water_entries_v2_${activeEmail.toLowerCase().trim()}`);
      const all: WaterIntakeEntry[] = raw ? JSON.parse(raw) : [];
      if (!dateStr) return all;
      return all.filter((e) => e.date === dateStr);
    } catch {
      return [];
    }
  },

  saveWaterEntries(entries: WaterIntakeEntry[]): void {
    if (typeof window === 'undefined') return;
    try {
      const activeEmail = this.getCurrentUserEmail() || 'guest';
      localStorage.setItem(
        `hw_water_entries_v2_${activeEmail.toLowerCase().trim()}`,
        JSON.stringify(entries)
      );
      notifyUserChanged();
    } catch {}
  },

  addWaterEntry(dateStr: string, amountMl: number, id?: string): WaterIntakeEntry {
    const profile = this.getProfile();
    const all = this.getWaterEntries();
    const entry: WaterIntakeEntry = {
      id: id || `water-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      user_id: profile.id || 'local-user',
      date: dateStr,
      amount_ml: Math.max(10, Math.min(5000, Math.round(amountMl))),
      logged_at: new Date().toISOString(),
    };
    this.saveWaterEntries([entry, ...all.filter((e) => e.id !== entry.id)]);
    return entry;
  },

  updateWaterEntry(id: string, amountMl: number): WaterIntakeEntry | null {
    const all = this.getWaterEntries();
    let updated: WaterIntakeEntry | null = null;
    const next = all.map((e) => {
      if (e.id === id) {
        updated = { ...e, amount_ml: Math.max(10, Math.min(5000, Math.round(amountMl))) };
        return updated;
      }
      return e;
    });
    if (updated) this.saveWaterEntries(next);
    return updated;
  },

  deleteWaterEntry(id: string): boolean {
    const all = this.getWaterEntries();
    const next = all.filter((e) => e.id !== id);
    if (next.length === all.length) return false;
    this.saveWaterEntries(next);
    return true;
  },

  getTodayWaterMl(dateStr?: string): number {
    const targetDate = dateStr || new Date().toISOString().split('T')[0];
    const entries = this.getWaterEntries(targetDate);
    if (entries.length > 0) {
      return entries.reduce((sum, e) => sum + (e.amount_ml || 0), 0);
    }
    if (typeof window === 'undefined') return 0;
    try {
      const activeEmail = this.getCurrentUserEmail() || 'guest';
      const raw = localStorage.getItem(`hw_water_v1_${activeEmail}_${targetDate}`);
      return raw ? Math.max(0, Number(raw) || 0) : 0;
    } catch {
      return 0;
    }
  },

  addTodayWaterMl(deltaMl: number): number {
    const todayStr = new Date().toISOString().split('T')[0];
    if (deltaMl > 0) {
      this.addWaterEntry(todayStr, deltaMl);
    }
    return this.getTodayWaterMl(todayStr);
  },

  getDailyFatGoal(): number {
    return this.getPersonalizedDailyTargets().daily_fat_target_g;
  },

  setDailyFatGoal(grams: number): UserProfile {
    const profile = this.getProfile();
    const cleanTarget = Math.max(20, Math.min(250, Math.round(grams)));
    const updated: UserProfile = {
      ...profile,
      daily_fat_goal: cleanTarget,
      updated_at: new Date().toISOString(),
    };
    this.saveProfile(updated);
    return updated;
  },

  getDailyWaterGoalMl(): number {
    return this.getPersonalizedDailyTargets().daily_water_target_ml;
  },

  setDailyWaterGoalMl(ml: number): UserProfile {
    const profile = this.getProfile();
    const cleanTarget = Math.max(500, Math.min(8000, Math.round(ml)));
    const updated: UserProfile = {
      ...profile,
      daily_water_goal_ml: cleanTarget,
      updated_at: new Date().toISOString(),
    };
    this.saveProfile(updated);
    return updated;
  },

  getDailyProteinTarget(): number {
    return this.getPersonalizedDailyTargets().daily_protein_target_g;
  },

  setDailyProteinTarget(grams: number): UserProfile {
    const profile = this.getProfile();
    const cleanTarget = Math.max(20, Math.min(400, Math.round(grams)));
    const updated: UserProfile = {
      ...profile,
      daily_protein_goal: cleanTarget,
      updated_at: new Date().toISOString(),
    };
    this.saveProfile(updated);
    return updated;
  },

  getDailyCalorieTarget(): number {
    return this.getPersonalizedDailyTargets().daily_calorie_target;
  },

  getTodayNutritionSummary(): DailyNutritionSummary {
    const logs = this.getFoodLogs();
    const todayStr = new Date().toISOString().split('T')[0];
    const todayLogs = logs.filter((l) => {
      try {
        return new Date(l.logged_at).toISOString().split('T')[0] === todayStr;
      } catch {
        return false;
      }
    });

    const sumField = (getter: (l: FoodLogEntry) => number | null | undefined) =>
      Math.round(
        todayLogs.reduce((acc, l) => {
          const v = getter(l);
          return acc + (typeof v === 'number' && Number.isFinite(v) ? v : 0);
        }, 0) * 10
      ) / 10;

    const targets = this.getPersonalizedDailyTargets();

    return {
      date: todayStr,
      calories_kcal: Math.round(sumField((l) => l.totals.macronutrients.calories_kcal)),
      protein_g: sumField((l) => l.totals.macronutrients.protein_g),
      carbs_g: sumField((l) => l.totals.macronutrients.carbs_g),
      total_fat_g: sumField((l) => l.totals.macronutrients.total_fat_g),
      saturated_fat_g: sumField((l) => l.totals.macronutrients.saturated_fat_g),
      fiber_g: sumField((l) => l.totals.macronutrients.fiber_g),
      sugar_g: sumField((l) => l.totals.macronutrients.sugar_g),
      water_ml: this.getTodayWaterMl(),
      daily_calorie_target: targets.daily_calorie_target,
      daily_protein_target: targets.daily_protein_target_g,
      daily_carbs_target: targets.daily_carbs_target_g,
      daily_fat_target: targets.daily_fat_target_g,
      daily_fiber_target: targets.daily_fiber_target_g,
      daily_water_target_ml: targets.daily_water_target_ml,
      entries_count: todayLogs.length,
    };
  },

  getWeeklyNutritionSummary(): WeeklyNutritionDay[] {
    const logs = this.getFoodLogs();
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const result: WeeklyNutritionDay[] = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];

      const dayLogs = logs.filter((l) => {
        try {
          return new Date(l.logged_at).toISOString().split('T')[0] === dateStr;
        } catch {
          return false;
        }
      });

      result.push({
        date: dateStr,
        day_label: dayNames[d.getDay()],
        calories_kcal: Math.round(
          dayLogs.reduce((acc, l) => acc + (l.totals.macronutrients.calories_kcal || 0), 0)
        ),
        protein_g:
          Math.round(
            dayLogs.reduce((acc, l) => acc + (l.totals.macronutrients.protein_g || 0), 0) * 10
          ) / 10,
        carbs_g:
          Math.round(
            dayLogs.reduce((acc, l) => acc + (l.totals.macronutrients.carbs_g || 0), 0) * 10
          ) / 10,
        total_fat_g:
          Math.round(
            dayLogs.reduce((acc, l) => acc + (l.totals.macronutrients.total_fat_g || 0), 0) * 10
          ) / 10,
        entries_count: dayLogs.length,
      });
    }

    return result;
  },
};

