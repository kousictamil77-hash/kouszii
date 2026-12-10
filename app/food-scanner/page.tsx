'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Camera,
  Upload,
  Sparkles,
  Dumbbell,
  Flame,
  History,
  AlertCircle,
  CheckCircle2,
  KeyRound,
  ScanLine,
  Utensils,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import {
  DailyNutritionSummary,
  FoodAnalysisResult,
  FoodLogEntry,
  FoodScanRecord,
  MealType,
  NutrientBreakdown,
  PersonalizedDailyTargets,
  UserProfile,
  WeeklyNutritionDay,
} from '@/lib/types';
import { LocalStore } from '@/lib/storage';
import { syncSupabaseSessionToLocalStore } from '@/lib/authSync';
import {
  createThumbnailDataUrl,
  optimizeImageFileToDataUrl,
} from '@/lib/nutrition/imageOptimizer';
import {
  computePer100gBreakdown,
  createEmptyNutrientBreakdown,
} from '@/lib/nutrition/scaling';
import { CameraScannerModal } from '@/components/FoodScanner/CameraScannerModal';
import { NutritionReportPanel } from '@/components/FoodScanner/NutritionReportPanel';
import { DailyNutritionGoalsPanel } from '@/components/FoodScanner/DailyNutritionGoalsPanel';
import { NutritionCharts } from '@/components/FoodScanner/NutritionCharts';
import { DailyFoodTracker } from '@/components/FoodScanner/DailyFoodTracker';

export default function FoodScannerPage() {
  const router = useRouter();
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const reportSectionRef = useRef<HTMLDivElement | null>(null);

  const [isReady, setIsReady] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [pendingUploadPreview, setPendingUploadPreview] = useState<{
    dataUrl: string;
    mimeType: string;
  } | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSavingLog, setIsSavingLog] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [aiConfigMissing, setAiConfigMissing] = useState(false);
  const [visionStatus, setVisionStatus] = useState<{
    aiVisionConfigured: boolean;
    provider: 'gemini' | 'openai' | null;
  } | null>(null);
  const [lastAttemptedImage, setLastAttemptedImage] = useState<{
    dataUrl: string;
    mimeType: string;
  } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const [activeImagePreview, setActiveImagePreview] = useState<string | null>(null);
  const [activeAnalysis, setActiveAnalysis] = useState<FoodAnalysisResult | null>(null);

  const [profile, setProfile] = useState<UserProfile>(LocalStore.getProfile());
  const [personalizedTargets, setPersonalizedTargets] = useState<PersonalizedDailyTargets>(
    LocalStore.getPersonalizedDailyTargets()
  );
  const [foodLogs, setFoodLogs] = useState<FoodLogEntry[]>([]);
  const [recentScans, setRecentScans] = useState<FoodScanRecord[]>([]);
  const [todaySummary, setTodaySummary] = useState<DailyNutritionSummary>(
    LocalStore.getTodayNutritionSummary()
  );
  const [weeklySummary, setWeeklySummary] = useState<WeeklyNutritionDay[]>(
    LocalStore.getWeeklyNutritionSummary()
  );

  const refreshNutritionState = useCallback(() => {
    setProfile(LocalStore.getProfile());
    setPersonalizedTargets(LocalStore.getPersonalizedDailyTargets());
    setFoodLogs(LocalStore.getFoodLogs());
    setRecentScans(LocalStore.getRecentFoodScans());
    setTodaySummary(LocalStore.getTodayNutritionSummary());
    setWeeklySummary(LocalStore.getWeeklyNutritionSummary());
  }, []);

  useEffect(() => {
    const initPage = async () => {
      await syncSupabaseSessionToLocalStore();

      // Also sync verified server session cookie if present
      if (!LocalStore.hasActiveUser()) {
        try {
          const sessRes = await fetch('/api/auth/session', { cache: 'no-store' });
          const sessJson = await sessRes.json().catch(() => null);
          if (sessJson?.authenticated && sessJson?.user?.email) {
            LocalStore.setCurrentUser(
              sessJson.user.email,
              sessJson.user.full_name || sessJson.user.email.split('@')[0],
              false
            );
          }
        } catch {}
      }

      if (!LocalStore.hasActiveUser()) {
        router.replace('/auth/login');
        return;
      }

      if (!LocalStore.isProfileSetupCompleted()) {
        router.replace('/profile');
        return;
      }

      // Hydrate persisted server/Supabase food logs for this user across sessions
      try {
        const logsRes = await fetch('/api/food/logs', { cache: 'no-store' });
        const logsJson = await logsRes.json().catch(() => null);
        if (logsJson?.success && Array.isArray(logsJson.data) && logsJson.data.length > 0) {
          const localLogs = LocalStore.getFoodLogs();
          const map = new Map<string, FoodLogEntry>();
          for (const item of logsJson.data as FoodLogEntry[]) {
            if (item?.id) map.set(item.id, item);
          }
          for (const item of localLogs) {
            if (item?.id && !map.has(item.id)) map.set(item.id, item);
          }
          const merged = Array.from(map.values()).sort(
            (a, b) => new Date(b.logged_at).getTime() - new Date(a.logged_at).getTime()
          );
          LocalStore.saveFoodLogs(merged);
        }
      } catch {}

      // Check live server AI Vision readiness (never exposes API keys)
      try {
        const statusRes = await fetch('/api/food/analyze', { cache: 'no-store' });
        const statusJson = await statusRes.json().catch(() => null);
        if (statusJson?.success) {
          setVisionStatus({
            aiVisionConfigured: Boolean(statusJson.aiVisionConfigured),
            provider: statusJson.provider || null,
          });
        }
      } catch {}

      refreshNutritionState();
      setIsReady(true);
    };

    initPage();
  }, [router, refreshNutritionState]);

  const showToast = (message: string) => {
    setToastMsg(message);
    setTimeout(() => setToastMsg(null), 4000);
  };

  const buildUserContextPayload = () => {
    const currentTargets = LocalStore.getPersonalizedDailyTargets();
    const currentSummary = LocalStore.getTodayNutritionSummary();
    const currentProfile = LocalStore.getProfile();
    return {
      fitnessGoal: currentTargets.fitness_goal,
      dietaryPreference: currentProfile.dietary_preference || 'balanced',
      dailyCalorieTarget: currentTargets.daily_calorie_target,
      dailyProteinTarget: currentTargets.daily_protein_target_g,
      dailyCarbsTarget: currentTargets.daily_carbs_target_g,
      dailyFatTarget: currentTargets.daily_fat_target_g,
      consumedCaloriesToday: currentSummary.calories_kcal,
      consumedProteinToday: currentSummary.protein_g,
      consumedCarbsToday: currentSummary.carbs_g,
      consumedFatToday: currentSummary.total_fat_g,
    };
  };

  const handleAnalyzeImage = async (dataUrl: string, mimeType: string) => {
    setIsAnalyzing(true);
    setErrorMsg(null);
    setAiConfigMissing(false);
    setLastAttemptedImage({ dataUrl, mimeType });

    try {
      const res = await fetch('/api/food/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: dataUrl,
          mimeType,
          userContext: buildUserContextPayload(),
        }),
      });

      const json = await res.json();

      if (!res.ok || !json?.success) {
        if (json?.code === 'AI_NOT_CONFIGURED') {
          setAiConfigMissing(true);
          setVisionStatus({ aiVisionConfigured: false, provider: null });
          setActiveImagePreview(dataUrl);
          setActiveAnalysis({
            id: `scan-${Date.now()}`,
            status: 'needs_confirmation',
            meal_title: 'Confirm Food in Photo',
            total_weight_grams: 0,
            overall_confidence: 0,
            cooking_methods: [],
            clarification_question:
              'Automatic AI image recognition needs a server GEMINI_API_KEY (or OPENAI_API_KEY). Confirm or tap the food(s) in your photo below to look up verified nutrition from USDA FoodData Central & IFCT right now.',
            recognized_items: [],
            item_breakdowns: [],
            totals: createEmptyNutrientBreakdown(),
            per_100g_totals: createEmptyNutrientBreakdown(),
            nutrition_sources: [],
            coach: null,
            is_estimate_label: 'Awaiting food confirmation for verified nutrition lookup.',
            analyzed_at: new Date().toISOString(),
          });
        } else {
          setErrorMsg(json?.error || 'Failed to analyze food image.');
          setActiveImagePreview(dataUrl);
        }
        setScannerOpen(false);
        setPendingUploadPreview(null);
        return;
      }

      const analysis: FoodAnalysisResult = json.data;
      setActiveImagePreview(dataUrl);
      setActiveAnalysis(analysis);
      setScannerOpen(false);
      setPendingUploadPreview(null);
      setTimeout(() => {
        reportSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);

      if (analysis.status === 'analyzed') {
        const thumb = await createThumbnailDataUrl(dataUrl, 240);
        const currentProfile = LocalStore.getProfile();
        LocalStore.addRecentFoodScan({
          id: analysis.id,
          user_id: currentProfile.id || 'local-user',
          image_thumbnail: thumb,
          analysis,
          created_at: new Date().toISOString(),
        });
        refreshNutritionState();
      }
    } catch (err: any) {
      setErrorMsg(err?.message || 'Network error while contacting AI Food Analyzer.');
      setScannerOpen(false);
      setPendingUploadPreview(null);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleConfirmFoods = async (
    confirmedFoods: { name: string; weightGrams: number; portionLabel?: string }[]
  ) => {
    setIsAnalyzing(true);
    setErrorMsg(null);

    try {
      const res = await fetch('/api/food/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          confirmedFoods,
          userContext: buildUserContextPayload(),
        }),
      });

      const json = await res.json();
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error || 'Could not look up nutrition for confirmed foods.');
        return;
      }

      const analysis: FoodAnalysisResult = json.data;
      setActiveAnalysis(analysis);

      const thumb = activeImagePreview
        ? await createThumbnailDataUrl(activeImagePreview, 240)
        : null;
      const currentProfile = LocalStore.getProfile();
      LocalStore.addRecentFoodScan({
        id: analysis.id,
        user_id: currentProfile.id || 'local-user',
        image_thumbnail: thumb,
        analysis,
        created_at: new Date().toISOString(),
      });
      refreshNutritionState();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to analyze confirmed foods.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleOpenManualConfirm = () => {
    setErrorMsg(null);
    setAiConfigMissing(false);
    setActiveImagePreview(null);
    setActiveAnalysis({
      id: `manual-${Date.now()}`,
      status: 'needs_confirmation',
      meal_title: 'Enter Your Meal',
      total_weight_grams: 0,
      overall_confidence: 100,
      cooking_methods: [],
      clarification_question:
        'Select quick-pick dishes or type any food name and portion weight (g) to get a complete verified nutrition report from USDA FoodData Central & IFCT.',
      recognized_items: [],
      item_breakdowns: [],
      totals: createEmptyNutrientBreakdown(),
      per_100g_totals: createEmptyNutrientBreakdown(),
      nutrition_sources: [],
      coach: null,
      is_estimate_label: 'Verified database nutrition lookup.',
      analyzed_at: new Date().toISOString(),
    });
    setTimeout(() => {
      reportSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleUploadFromDashboard = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setAiConfigMissing(false);

    try {
      const optimized = await optimizeImageFileToDataUrl(file, 1280, 0.85);
      setPendingUploadPreview(optimized);
      setScannerOpen(true);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Invalid image upload.');
    }
  };

  const handleSaveToTracker = async (
    mealType: MealType,
    adjustedWeightGrams: number,
    adjustedTotals: NutrientBreakdown
  ) => {
    if (!activeAnalysis) return;
    setIsSavingLog(true);

    try {
      const baseWeight =
        activeAnalysis.total_weight_grams > 0 ? activeAnalysis.total_weight_grams : 100;
      const multiplier = Math.round((adjustedWeightGrams / baseWeight) * 100) / 100;
      const per100g = computePer100gBreakdown(adjustedTotals, adjustedWeightGrams);
      const thumb = activeImagePreview
        ? await createThumbnailDataUrl(activeImagePreview, 200)
        : null;

      const generatedId = `food-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      const payload = {
        id: generatedId,
        meal_type: mealType,
        food_name: activeAnalysis.meal_title,
        portion_label: `${adjustedWeightGrams} g`,
        base_weight_grams: baseWeight,
        weight_grams: adjustedWeightGrams,
        portion_multiplier: multiplier,
        totals: adjustedTotals,
        per_100g: per100g,
        item_breakdowns: activeAnalysis.item_breakdowns,
        nutrition_sources: activeAnalysis.nutrition_sources,
        image_thumbnail: thumb,
        logged_at: new Date().toISOString(),
      };

      let savedId: string = generatedId;
      try {
        const res = await fetch('/api/food/logs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const json = await res.json();
          if (json?.data?.id) savedId = json.data.id;
        }
      } catch {}

      LocalStore.addFoodLog({
        ...payload,
        id: savedId,
      });

      refreshNutritionState();
      showToast(`Saved ${activeAnalysis.meal_title} to ${mealType}!`);
    } finally {
      setIsSavingLog(false);
    }
  };

  const handleUpdatePortion = async (
    id: string,
    newWeightGrams: number,
    mealType: MealType
  ) => {
    const updated = LocalStore.updateFoodLogPortion(id, newWeightGrams, mealType);
    if (!updated) return;

    try {
      await fetch(`/api/food/logs/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weight_grams: updated.weight_grams,
          portion_label: updated.portion_label,
          portion_multiplier: updated.portion_multiplier,
          totals: updated.totals,
          meal_type: updated.meal_type,
        }),
      });
    } catch {}

    refreshNutritionState();
    showToast('Portion size updated.');
  };

  const handleDeleteFoodLog = async (id: string) => {
    try {
      await fetch(`/api/food/logs/${id}`, { method: 'DELETE' });
    } catch {}
    LocalStore.deleteFoodLog(id);
    refreshNutritionState();
    showToast('Food entry removed.');
  };

  const handleUpdateProteinTarget = (newTarget: number) => {
    LocalStore.setDailyProteinTarget(newTarget);
    refreshNutritionState();
    showToast(`Daily protein goal updated to ${newTarget} g.`);
  };

  const handleSaveProfileNutritionSettings = (
    patch: Partial<UserProfile>,
    resetOverrides = false
  ) => {
    const current = LocalStore.getProfile();
    const updated: UserProfile = {
      ...current,
      ...patch,
      ...(resetOverrides
        ? { daily_calorie_goal: undefined, daily_protein_goal: undefined }
        : {}),
      updated_at: new Date().toISOString(),
    };
    LocalStore.saveProfile(updated);
    refreshNutritionState();
    showToast('Personalized daily nutrition targets recalculated!');
  };

  const handleAdjustWaterMl = (deltaMl: number) => {
    LocalStore.addTodayWaterMl(deltaMl);
    refreshNutritionState();
  };

  const handleOpenRecentScan = (scan: FoodScanRecord) => {
    setActiveAnalysis(scan.analysis);
    setActiveImagePreview(scan.image_thumbnail || null);
    setErrorMsg(null);
    setTimeout(() => {
      reportSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  if (!isReady) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center text-slate-400 text-sm">
        Loading AI Food Scanner...
      </div>
    );
  }

  const todayLogs = foodLogs.filter((l) => {
    try {
      return new Date(l.logged_at).toISOString().split('T')[0] === todaySummary.date;
    } catch {
      return false;
    }
  });

  const proteinPct = Math.min(
    100,
    Math.round((todaySummary.protein_g / Math.max(1, todaySummary.daily_protein_target)) * 100)
  );
  const caloriePct = Math.min(
    100,
    Math.round((todaySummary.calories_kcal / Math.max(1, todaySummary.daily_calorie_target)) * 100)
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed top-20 right-6 z-50 p-4 rounded-2xl bg-emerald-950 border border-emerald-500 text-emerald-300 shadow-2xl flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs sm:text-sm font-semibold">{toastMsg}</span>
        </div>
      )}

      {/* Hidden File Input for Dashboard Upload */}
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleUploadFromDashboard}
        className="hidden"
      />

      {/* Single-Page Section Navigation Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { href: '#ai-food-camera-scanner', label: '1. Camera Scanner' },
          ...(activeAnalysis
            ? [
                { href: '#scanned-food-info', label: '2. Scanned Info' },
                { href: '#complete-nutrition-report', label: '3. Complete Nutrition' },
                { href: '#vitamins-and-minerals', label: '6. Vitamins & Minerals' },
                { href: '#ai-nutrition-recommendations', label: '7. AI Coach' },
              ]
            : []),
          { href: '#daily-nutrition-goals', label: '4. Daily Nutrition Goals' },
          { href: '#nutrition-progress', label: '5. Protein & Calorie Progress' },
          { href: '#todays-food-history', label: '8. Today’s Food History' },
        ].map((item) => (
          <a
            key={item.href}
            href={item.href}
            className="px-3 py-1.5 rounded-xl bg-[#151F35] hover:bg-[#202D49] border border-[#34415E] hover:border-[#06D6C7]/50 text-[11px] font-bold text-[#AAB5CC] hover:text-[#F8FAFC] transition-colors"
          >
            {item.label}
          </a>
        ))}
      </div>

      {/* SECTION 1: AI Food Camera Scanner Hero */}
      <section
        id="ai-food-camera-scanner"
        className="rounded-3xl bg-gradient-to-br from-[#8B5CF6]/20 via-[#202D49] to-[#151F35] border border-[#34415E] hover:border-[#06D6C7]/50 transition-colors p-6 sm:p-8 shadow-glass space-y-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-[#06D6C7]/15 to-[#8B5CF6]/20 border border-[#06D6C7]/40 text-[#06D6C7] text-xs font-bold">
                <ScanLine className="w-3.5 h-3.5 text-[#8B5CF6]" />
                <span>Section 1 • Complete AI Nutrition Analyzer</span>
              </div>
              {visionStatus && (
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${
                    visionStatus.aiVisionConfigured
                      ? 'bg-[#A3E635]/15 border-[#A3E635]/40 text-[#A3E635]'
                      : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  }`}
                >
                  <Sparkles className="w-3 h-3" />
                  {visionStatus.aiVisionConfigured
                    ? `${visionStatus.provider === 'openai' ? 'OpenAI' : 'Gemini'} Vision Ready`
                    : 'AI Vision Key Needed (Fallback Ready)'}
                </span>
              )}
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#F8FAFC] font-heading tracking-tight">
              AI Food Scanner
            </h1>
            <p className="text-[#AAB5CC] text-sm sm:text-base">
              Scan your meal with your rear camera or upload a photo to analyze macros, vitamins,
              minerals, BMR/TDEE targets, and goal-personalized food recommendations.
            </p>

            {/* Primary Scanner Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setPendingUploadPreview(null);
                  setScannerOpen(true);
                }}
                className="btn-neon-primary px-7 py-4 rounded-2xl font-extrabold text-sm flex items-center gap-2.5"
              >
                <Camera className="w-5 h-5" />
                <span>Scan Food (Camera)</span>
              </button>

              <button
                type="button"
                onClick={() => uploadInputRef.current?.click()}
                className="px-5 py-4 rounded-2xl bg-[#151F35] hover:bg-[#202D49] text-[#F8FAFC] font-bold text-sm border border-[#34415E] hover:border-[#06D6C7]/60 flex items-center gap-2 transition-all"
              >
                <Upload className="w-4 h-4 text-[#06D6C7]" />
                <span>Upload from Gallery</span>
              </button>

              <button
                type="button"
                onClick={handleOpenManualConfirm}
                className="px-5 py-4 rounded-2xl bg-[#151F35] hover:bg-[#202D49] text-[#AAB5CC] hover:text-[#F8FAFC] font-bold text-sm border border-[#34415E] hover:border-[#8B5CF6]/60 flex items-center gap-2 transition-all"
              >
                <Utensils className="w-4 h-4 text-[#8B5CF6]" />
                <span>Search / Enter Meal</span>
              </button>
            </div>
          </div>

          {/* Today's Protein & Calorie Quick Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5 w-full lg:w-80 shrink-0">
            <div className="p-4 rounded-2xl bg-[#101629]/80 border border-[#06D6C7]/40 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#AAB5CC] font-semibold flex items-center gap-1.5">
                  <Dumbbell className="w-4 h-4 text-[#06D6C7]" />
                  Today&apos;s Protein
                </span>
                <span className="text-[#06D6C7] font-extrabold">{proteinPct}%</span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-black text-[#F8FAFC] font-heading">
                  {todaySummary.protein_g.toFixed(1)} g
                </span>
                <span className="text-xs text-[#AAB5CC]">
                  / {todaySummary.daily_protein_target} g goal
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#151F35] overflow-hidden border border-[#34415E]/60">
                <div
                  className="h-full bg-gradient-to-r from-[#06D6C7] to-[#8B5CF6] rounded-full transition-all duration-500"
                  style={{ width: `${proteinPct}%` }}
                />
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[#101629]/80 border border-[#A3E635]/40 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#AAB5CC] font-semibold flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-[#FF6685]" />
                  Today&apos;s Calories
                </span>
                <span className="text-[#A3E635] font-extrabold">{caloriePct}%</span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-black text-[#F8FAFC] font-heading">
                  {todaySummary.calories_kcal.toLocaleString()} kcal
                </span>
                <span className="text-xs text-[#AAB5CC]">
                  / {todaySummary.daily_calorie_target.toLocaleString()} kcal
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#151F35] overflow-hidden border border-[#34415E]/60">
                <div
                  className="h-full bg-gradient-to-r from-[#A3E635] to-[#06D6C7] rounded-full transition-all duration-500"
                  style={{ width: `${caloriePct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Error / Optional AI Key Notice / Retry Controls */}
      {(errorMsg || aiConfigMissing) && (
        <div className="rounded-2xl glass-panel border border-[#8B5CF6]/45 p-5 space-y-3">
          {errorMsg && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-[#FF6685] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#FF6685]">Food Analysis Issue</h3>
                  <p className="text-xs text-[#AAB5CC] leading-relaxed">{errorMsg}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {lastAttemptedImage && (
                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() =>
                      handleAnalyzeImage(lastAttemptedImage.dataUrl, lastAttemptedImage.mimeType)
                    }
                    className="btn-neon-primary px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-60"
                  >
                    {isAnalyzing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5" />
                    )}
                    <span>{isAnalyzing ? 'Retrying...' : 'Retry AI Recognition'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleOpenManualConfirm}
                  className="px-4 py-2 rounded-xl bg-[#151F35] hover:bg-[#202D49] border border-[#34415E] text-xs font-bold text-[#F8FAFC]"
                >
                  Confirm Manually
                </button>
              </div>
            </div>
          )}

          {aiConfigMissing && (
            <div className="p-3.5 rounded-xl bg-[#101629]/85 border border-[#34415E] text-xs text-[#AAB5CC] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-[#06D6C7] flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5" />
                  Auto-Vision Recognition Not Configured Yet (Manual Confirmation Active Below)
                </div>
                {lastAttemptedImage && (
                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() =>
                      handleAnalyzeImage(lastAttemptedImage.dataUrl, lastAttemptedImage.mimeType)
                    }
                    className="px-3 py-1 rounded-lg bg-[#151F35] hover:bg-[#202D49] border border-[#06D6C7]/45 text-[#06D6C7] text-[11px] font-bold inline-flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Retry Scan</span>
                  </button>
                )}
              </div>
              <p>
                To enable automatic photo recognition, add{' '}
                <code className="px-1.5 py-0.5 rounded bg-[#151F35] text-[#06D6C7]">GEMINI_API_KEY</code>{' '}
                (or <code className="px-1.5 py-0.5 rounded bg-[#151F35] text-[#06D6C7]">OPENAI_API_KEY</code>) to{' '}
                <code className="px-1.5 py-0.5 rounded bg-[#151F35] text-[#F8FAFC]">.env.local</code> or Vercel
                Environment Variables, then redeploy/restart. You can still confirm your meal below right now using verified USDA &amp; IFCT data.
              </p>
            </div>
          )}
        </div>
      )}

      {/* SECTIONS 2, 3, 6 & 7: Active Scanned / Confirmed Food Report */}
      <div ref={reportSectionRef}>
        {activeAnalysis && (
          <NutritionReportPanel
            key={activeAnalysis.id}
            analysis={activeAnalysis}
            imagePreview={activeImagePreview}
            todaySummary={todaySummary}
            personalizedTargets={personalizedTargets}
            dietaryPreference={profile.dietary_preference || 'balanced'}
            onUpdateProteinTarget={handleUpdateProteinTarget}
            onConfirmFoods={handleConfirmFoods}
            onSaveToTracker={handleSaveToTracker}
            onRescan={() => {
              setPendingUploadPreview(null);
              setScannerOpen(true);
            }}
            onDismiss={() => {
              setActiveAnalysis(null);
              setActiveImagePreview(null);
            }}
            isSubmittingConfirmation={isAnalyzing}
            isSavingLog={isSavingLog}
          />
        )}
      </div>

      {/* Recently Scanned Foods */}
      <div className="rounded-3xl glass-panel border border-[#34415E] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-[#F8FAFC] font-heading flex items-center gap-2">
            <History className="w-4 h-4 text-[#06D6C7]" />
            Recently Scanned Foods
          </h2>
          <span className="text-xs text-[#AAB5CC]">{recentScans.length} saved scans</span>
        </div>

        {recentScans.length === 0 ? (
          <div className="py-6 text-center text-xs text-[#AAB5CC]">
            No foods scanned yet. Tap <strong className="text-[#06D6C7]">Scan Food</strong>,{' '}
            <strong className="text-[#F8FAFC]">Upload from Gallery</strong>, or{' '}
            <strong className="text-[#8B5CF6]">Search / Enter Meal</strong> above to analyze your first meal.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {recentScans.slice(0, 8).map((scan) => {
              const cals = scan.analysis.totals.macronutrients.calories_kcal;
              const prot = scan.analysis.totals.macronutrients.protein_g;
              return (
                <button
                  key={scan.id}
                  type="button"
                  onClick={() => handleOpenRecentScan(scan)}
                  className="text-left p-3.5 rounded-2xl bg-[#151F35]/90 hover:bg-[#202D49] border border-[#34415E] hover:border-[#06D6C7]/55 transition-all flex items-center gap-3 group hover:-translate-y-0.5"
                >
                  {scan.image_thumbnail ? (
                    <img
                      src={scan.image_thumbnail}
                      alt={scan.analysis.meal_title}
                      className="w-12 h-12 rounded-xl object-cover border border-[#34415E] shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-[#06D6C7]/20 to-[#8B5CF6]/20 border border-[#06D6C7]/40 text-[#06D6C7] flex items-center justify-center shrink-0">
                      <Sparkles className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-[#F8FAFC] group-hover:text-[#06D6C7] truncate">
                      {scan.analysis.meal_title}
                    </p>
                    <p className="text-[11px] text-[#AAB5CC]">
                      {cals !== null ? `${Math.round(cals)} kcal` : 'Cal: N/A'} •{' '}
                      <span className="text-[#A3E635] font-semibold">
                        {prot !== null ? `${prot.toFixed(1)} g P` : 'P: N/A'}
                      </span>
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* SECTION 4: Your Personalized Daily Nutrition Goals (BMR / TDEE Calculator) */}
      <DailyNutritionGoalsPanel
        profile={profile}
        targets={personalizedTargets}
        todaySummary={todaySummary}
        onSaveProfileNutritionSettings={handleSaveProfileNutritionSettings}
        onAdjustWaterMl={handleAdjustWaterMl}
      />

      {/* SECTION 5: Protein and Calorie Progress + Charts & Daily Micronutrients */}
      <section id="nutrition-progress" className="space-y-4">
        <div className="flex items-center justify-between px-1">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#06D6C7]">
              Section 5 • Protein, Calorie &amp; Daily Nutrient Analytics
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#F8FAFC] font-heading">
              Protein, Calorie &amp; Macro Progress
            </h2>
          </div>
        </div>
        <NutritionCharts
          todaySummary={todaySummary}
          weeklySummary={weeklySummary}
          todayLogs={todayLogs}
        />
      </section>

      {/* SECTION 8: Today's Food History */}
      <section id="todays-food-history">
        <DailyFoodTracker
          logs={foodLogs}
          onUpdatePortion={handleUpdatePortion}
          onDeleteLog={handleDeleteFoodLog}
          onRescanFood={() => {
            setPendingUploadPreview(null);
            setScannerOpen(true);
          }}
        />
      </section>

      {/* Live Camera Scanner Modal */}
      <CameraScannerModal
        isOpen={scannerOpen}
        onClose={() => {
          setScannerOpen(false);
          setPendingUploadPreview(null);
        }}
        onAnalyzeImage={handleAnalyzeImage}
        isAnalyzing={isAnalyzing}
        initialCapturedImage={pendingUploadPreview}
      />
    </div>
  );
}
