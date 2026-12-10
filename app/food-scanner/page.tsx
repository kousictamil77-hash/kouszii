'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Camera,
  Upload,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  KeyRound,
  ScanLine,
  Utensils,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import {
  FoodAnalysisResult,
  FoodLogEntry,
  MealType,
  NutrientBreakdown,
  UserProfile,
  WaterIntakeEntry,
} from '@/lib/types';
import { LocalStore } from '@/lib/storage';
import { syncSupabaseSessionToLocalStore } from '@/lib/authSync';
import { calculatePersonalizedDailyTargets } from '@/lib/nutrition/requirements';
import {
  createThumbnailDataUrl,
  optimizeImageFileToDataUrl,
} from '@/lib/nutrition/imageOptimizer';
import {
  computePer100gBreakdown,
  createEmptyNutrientBreakdown,
} from '@/lib/nutrition/scaling';
import { CameraScannerModal } from '@/components/FoodScanner/CameraScannerModal';
import { ScannedFoodResultsCard } from '@/components/FoodScanner/ScannedFoodResultsCard';
import { DailyProteinGoalCard } from '@/components/FoodScanner/DailyProteinGoalCard';
import { DailyFatTrackerCard } from '@/components/FoodScanner/DailyFatTrackerCard';
import { DailyWaterTrackerCard } from '@/components/FoodScanner/DailyWaterTrackerCard';
import { ProteinHistoryCharts } from '@/components/FoodScanner/ProteinHistoryCharts';

export default function FoodScannerPage() {
  const router = useRouter();
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);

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

  const [selectedDate, setSelectedDate] = useState<string>(() =>
    new Date().toISOString().split('T')[0]
  );

  const [profile, setProfile] = useState<UserProfile>(LocalStore.getProfile());
  const [foodLogs, setFoodLogs] = useState<FoodLogEntry[]>([]);
  const [waterEntries, setWaterEntries] = useState<WaterIntakeEntry[]>([]);
  const [proteinGoalG, setProteinGoalG] = useState<number>(LocalStore.getDailyProteinTarget());
  const [fatGoalG, setFatGoalG] = useState<number>(LocalStore.getDailyFatGoal());
  const [waterGoalMl, setWaterGoalMl] = useState<number>(LocalStore.getDailyWaterGoalMl());

  const refreshState = useCallback(() => {
    setProfile(LocalStore.getProfile());
    setFoodLogs(LocalStore.getFoodLogs());
    setWaterEntries(LocalStore.getWaterEntries());
    setProteinGoalG(LocalStore.getDailyProteinTarget());
    setFatGoalG(LocalStore.getDailyFatGoal());
    setWaterGoalMl(LocalStore.getDailyWaterGoalMl());
  }, []);

  useEffect(() => {
    const initPage = async () => {
      await syncSupabaseSessionToLocalStore();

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

      // Hydrate persisted food logs & water entries across logout/login
      try {
        const [logsRes, waterRes, statusRes] = await Promise.all([
          fetch('/api/food/logs', { cache: 'no-store' }),
          fetch('/api/food/water', { cache: 'no-store' }),
          fetch('/api/food/analyze', { cache: 'no-store' }),
        ]);

        const [logsJson, waterJson, statusJson] = await Promise.all([
          logsRes.json().catch(() => null),
          waterRes.json().catch(() => null),
          statusRes.json().catch(() => null),
        ]);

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

        if (waterJson?.success) {
          if (Array.isArray(waterJson.entries) && waterJson.entries.length > 0) {
            const localW = LocalStore.getWaterEntries();
            const map = new Map<string, WaterIntakeEntry>();
            for (const w of waterJson.entries as WaterIntakeEntry[]) {
              if (w?.id) map.set(w.id, w);
            }
            for (const w of localW) {
              if (w?.id && !map.has(w.id)) map.set(w.id, w);
            }
            LocalStore.saveWaterEntries(Array.from(map.values()));
          }
          if (typeof waterJson.dailyGoalMl === 'number' && waterJson.dailyGoalMl >= 500) {
            LocalStore.setDailyWaterGoalMl(waterJson.dailyGoalMl);
          }
        }

        if (statusJson?.success) {
          setVisionStatus({
            aiVisionConfigured: Boolean(statusJson.aiVisionConfigured),
            provider: statusJson.provider || null,
          });
        }
      } catch {}

      refreshState();
      setIsReady(true);
    };

    initPage();
  }, [router, refreshState]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const suggestedProteinG = useMemo(() => {
    return calculatePersonalizedDailyTargets(profile, {
      respectCustomProtein: false,
      respectCustomCalories: false,
    }).daily_protein_target_g;
  }, [profile]);

  // Totals for selectedDate (defaults to today)
  const selectedDayLogs = useMemo(() => {
    return foodLogs.filter((l) => {
      try {
        return new Date(l.logged_at).toISOString().split('T')[0] === selectedDate;
      } catch {
        return false;
      }
    });
  }, [foodLogs, selectedDate]);

  const selectedDayProteinConsumed = useMemo(() => {
    return (
      Math.round(
        selectedDayLogs.reduce((sum, l) => sum + (l.totals.macronutrients.protein_g || 0), 0) *
          10
      ) / 10
    );
  }, [selectedDayLogs]);

  const selectedDayFatConsumed = useMemo(() => {
    return (
      Math.round(
        selectedDayLogs.reduce((sum, l) => sum + (l.totals.macronutrients.total_fat_g || 0), 0) *
          10
      ) / 10
    );
  }, [selectedDayLogs]);

  const selectedDayWaterEntries = useMemo(() => {
    return waterEntries.filter((w) => w.date === selectedDate);
  }, [waterEntries, selectedDate]);

  const handleAnalyzeImage = async (dataUrl: string, mimeType: string) => {
    setIsAnalyzing(true);
    setErrorMsg(null);
    setAiConfigMissing(false);
    setLastAttemptedImage({ dataUrl, mimeType });

    try {
      const res = await fetch('/api/food/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: dataUrl, mimeType }),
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
              'Automatic Gemini Vision recognition requires a server GEMINI_API_KEY. Confirm the food name and serving size below to calculate Protein & Fat from USDA / IFCT right now.',
            recognized_items: [],
            item_breakdowns: [],
            totals: createEmptyNutrientBreakdown(),
            per_100g_totals: createEmptyNutrientBreakdown(),
            nutrition_sources: [],
            coach: null,
            is_estimate_label: 'Awaiting confirmation for USDA / IFCT lookup.',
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
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Network error while analyzing meal photo.');
      setScannerOpen(false);
      setPendingUploadPreview(null);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleConfirmFoods = async (
    confirmedFoods: {
      name: string;
      weightGrams: number;
      portionLabel?: string;
      lookupQuery?: string;
    }[]
  ) => {
    setIsAnalyzing(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/food/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmedFoods }),
      });
      const json = await res.json();
      if (!res.ok || !json?.success) {
        setErrorMsg(json?.error || 'Could not calculate Protein & Fat for that food.');
        return;
      }
      setActiveAnalysis(json.data);
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to look up verified nutrition.');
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
      meal_title: 'Enter Your Food',
      total_weight_grams: 0,
      overall_confidence: 100,
      cooking_methods: [],
      clarification_question:
        'Pick a dish below or type any food name and serving weight (g) to calculate Protein & Fat.',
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
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleUploadFromGallery = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
      setErrorMsg(err?.message || 'Invalid image selected.');
    }
  };

  const handleAddToDailyTracker = async (
    mealType: MealType,
    adjustedWeightGrams: number,
    adjustedTotals: NutrientBreakdown,
    scanKey: string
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
      const nowIso = new Date().toISOString();
      const todayKey = nowIso.split('T')[0];

      // Preserve user's selectedDate if viewing another day, else use now
      const loggedAtIso =
        selectedDate === todayKey ? nowIso : `${selectedDate}T12:00:00.000Z`;

      const payload = {
        id: generatedId,
        client_scan_key: scanKey,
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
        logged_at: loggedAtIso,
      };

      let savedId = generatedId;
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

      LocalStore.addFoodLog({ ...payload, id: savedId });
      refreshState();
      showToast(`Added ${activeAnalysis.meal_title} to Daily Tracker!`);
    } finally {
      setIsSavingLog(false);
    }
  };

  const handleUpdateMealPortion = async (id: string, newWeightGrams: number) => {
    const updated = LocalStore.updateFoodLogPortion(id, newWeightGrams);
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
        }),
      });
    } catch {}
    refreshState();
    showToast('Serving size updated.');
  };

  const handleDeleteMeal = async (id: string) => {
    try {
      await fetch(`/api/food/logs/${id}`, { method: 'DELETE' });
    } catch {}
    LocalStore.deleteFoodLog(id);
    refreshState();
    showToast('Food entry removed.');
  };

  const handleSaveProteinGoal = (grams: number) => {
    LocalStore.setDailyProteinTarget(grams);
    refreshState();
    showToast(`Daily Protein Goal updated to ${grams} g.`);
  };

  const handleResetProteinToSuggested = () => {
    const cur = LocalStore.getProfile();
    LocalStore.saveProfile({ ...cur, daily_protein_goal: undefined });
    refreshState();
    showToast(`Reset Protein Goal to suggested ${suggestedProteinG} g.`);
  };

  const handleSaveFatGoal = (grams: number) => {
    LocalStore.setDailyFatGoal(grams);
    refreshState();
    showToast(`Daily Fat Goal updated to ${grams} g.`);
  };

  const handleAddWater = async (amountMl: number) => {
    const entry = LocalStore.addWaterEntry(selectedDate, amountMl);
    try {
      await fetch('/api/food/water', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
      });
    } catch {}
    refreshState();
    showToast(`+${amountMl} ml water added.`);
  };

  const handleUpdateWaterEntry = async (id: string, amountMl: number) => {
    LocalStore.updateWaterEntry(id, amountMl);
    try {
      await fetch('/api/food/water', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, amount_ml: amountMl }),
      });
    } catch {}
    refreshState();
  };

  const handleDeleteWaterEntry = async (id: string) => {
    LocalStore.deleteWaterEntry(id);
    try {
      await fetch(`/api/food/water?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch {}
    refreshState();
  };

  const handleUpdateWaterGoalMl = async (goalMl: number) => {
    LocalStore.setDailyWaterGoalMl(goalMl);
    try {
      await fetch('/api/food/water', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dailyGoalMl: goalMl }),
      });
    } catch {}
    refreshState();
    showToast(`Daily Water Goal updated to ${(goalMl / 1000).toFixed(1)} L.`);
  };

  if (!isReady) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center text-[#AAB5CC] text-sm">
        Loading AI Food Scanner...
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-7">
      {/* Toast */}
      {toastMsg && (
        <div className="fixed top-20 right-6 z-50 p-4 rounded-2xl bg-emerald-950 border border-emerald-500 text-emerald-300 shadow-2xl flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          <span className="text-xs sm:text-sm font-semibold">{toastMsg}</span>
        </div>
      )}

      {/* Hidden Gallery Input */}
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleUploadFromGallery}
        className="hidden"
      />

      {/* SECTION 1: AI Food Scanner */}
      <section
        id="ai-food-scanner"
        className="rounded-3xl bg-gradient-to-br from-[#8B5CF6]/20 via-[#202D49] to-[#151F35] border border-[#34415E] p-6 sm:p-8 shadow-glass space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-[#06D6C7]/15 to-[#8B5CF6]/20 border border-[#06D6C7]/40 text-[#06D6C7] text-xs font-bold">
              <ScanLine className="w-3.5 h-3.5 text-[#8B5CF6]" />
              <span>Section 1 • AI Food Scanner</span>
            </span>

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
                  ? 'Gemini Vision Ready'
                  : 'AI Vision Key Needed (Manual Fallback Active)'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-[#AAB5CC]">
            <span>Viewing Date:</span>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[#101629] border border-[#34415E] text-[#F8FAFC] text-xs font-bold"
            />
          </div>
        </div>

        <div className="space-y-2 max-w-2xl">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#F8FAFC] font-heading tracking-tight">
            Protein, Fat &amp; Water Tracker
          </h1>
          <p className="text-sm sm:text-base text-[#AAB5CC]">
            Scan any food photo with Gemini AI to track your daily Protein, Fat, and Water goals cleanly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              setPendingUploadPreview(null);
              setScannerOpen(true);
            }}
            className="btn-neon-primary px-7 py-4 rounded-2xl font-extrabold text-sm inline-flex items-center gap-2.5"
          >
            <Camera className="w-5 h-5" />
            <span>Scan Food (Camera)</span>
          </button>

          <button
            type="button"
            onClick={() => uploadInputRef.current?.click()}
            className="px-5 py-4 rounded-2xl bg-[#151F35] hover:bg-[#202D49] text-[#F8FAFC] font-bold text-sm border border-[#34415E] hover:border-[#06D6C7]/60 inline-flex items-center gap-2 transition-all"
          >
            <Upload className="w-4 h-4 text-[#06D6C7]" />
            <span>Upload Image</span>
          </button>

          <button
            type="button"
            onClick={handleOpenManualConfirm}
            className="px-5 py-4 rounded-2xl bg-[#151F35] hover:bg-[#202D49] text-[#AAB5CC] hover:text-[#F8FAFC] font-bold text-sm border border-[#34415E] hover:border-[#8B5CF6]/60 inline-flex items-center gap-2 transition-all"
          >
            <Utensils className="w-4 h-4 text-[#8B5CF6]" />
            <span>Enter Food Manually</span>
          </button>
        </div>
      </section>

      {/* Error / AI Key Notice with Retry */}
      {(errorMsg || aiConfigMissing) && (
        <div className="rounded-2xl glass-panel border border-[#8B5CF6]/45 p-5 space-y-3">
          {errorMsg && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-[#FF6685] shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-bold text-[#FF6685]">Scan Issue</h3>
                  <p className="text-xs text-[#AAB5CC]">{errorMsg}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {lastAttemptedImage && (
                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() =>
                      handleAnalyzeImage(lastAttemptedImage.dataUrl, lastAttemptedImage.mimeType)
                    }
                    className="btn-neon-primary px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5"
                  >
                    {isAnalyzing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="w-3.5 h-3.5" />
                    )}
                    <span>Retry Scan</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleOpenManualConfirm}
                  className="px-4 py-2 rounded-xl bg-[#151F35] border border-[#34415E] text-xs font-bold text-[#F8FAFC]"
                >
                  Confirm Manually
                </button>
              </div>
            </div>
          )}

          {aiConfigMissing && (
            <div className="p-3.5 rounded-xl bg-[#101629]/85 border border-[#34415E] text-xs text-[#AAB5CC] space-y-1">
              <div className="font-bold text-[#06D6C7] flex items-center gap-1.5">
                <KeyRound className="w-3.5 h-3.5" />
                Add <code className="text-[#F8FAFC]">GEMINI_API_KEY</code> in Environment Variables for Automatic Photo Recognition
              </div>
              <p>
                You can still confirm your food item(s) below right now using verified USDA &amp; IFCT data.
              </p>
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: Scanned Food Results (Image, Protein & Fat ONLY) */}
      <div ref={resultsRef}>
        {activeAnalysis && (
          <ScannedFoodResultsCard
            key={activeAnalysis.id}
            analysis={activeAnalysis}
            imagePreview={activeImagePreview}
            onConfirmFoods={handleConfirmFoods}
            onAddToTracker={handleAddToDailyTracker}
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

      {/* SECTION 3: Daily Nutrition Goals (YOUR DAILY PROTEIN GOAL) */}
      <DailyProteinGoalCard
        profile={profile}
        proteinGoalG={proteinGoalG}
        proteinConsumedG={selectedDayProteinConsumed}
        suggestedProteinG={suggestedProteinG}
        onSaveProteinGoal={handleSaveProteinGoal}
        onResetProteinGoalToSuggested={handleResetProteinToSuggested}
      />

      {/* SECTION 4 & SECTION 5: Daily Fat Tracker + Daily Water Tracker */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <DailyFatTrackerCard
          fatGoalG={fatGoalG}
          fatConsumedG={selectedDayFatConsumed}
          onSaveFatGoal={handleSaveFatGoal}
        />

        <DailyWaterTrackerCard
          selectedDate={selectedDate}
          waterGoalMl={waterGoalMl}
          entries={selectedDayWaterEntries}
          onAddWater={handleAddWater}
          onUpdateEntry={handleUpdateWaterEntry}
          onDeleteEntry={handleDeleteWaterEntry}
          onUpdateGoalMl={handleUpdateWaterGoalMl}
        />
      </div>

      {/* SECTION 6: Protein History (Daily | Weekly | Monthly) */}
      <ProteinHistoryCharts
        logs={foodLogs}
        proteinGoalG={proteinGoalG}
        selectedDate={selectedDate}
        onSelectDate={setSelectedDate}
        onUpdatePortion={handleUpdateMealPortion}
        onDeleteLog={handleDeleteMeal}
      />

      {/* Camera Modal */}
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
