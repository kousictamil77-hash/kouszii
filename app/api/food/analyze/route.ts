import { NextRequest, NextResponse } from 'next/server';
import {
  FoodAnalysisResult,
  MatchedFoodItemNutrition,
  RecognizedFoodItem,
} from '@/lib/types';
import {
  getVisionConfigurationStatus,
  recognizeFoodFromImage,
  VisionConfigError,
  VisionUpstreamError,
} from '@/lib/nutrition/vision';
import { lookupVerifiedNutrition } from '@/lib/nutrition/usda';
import {
  computePer100gBreakdown,
  createEmptyNutrientBreakdown,
  scaleNutrientBreakdown,
  sumNutrientBreakdowns,
} from '@/lib/nutrition/scaling';
import {
  buildNutritionCoachRecommendations,
  CoachUserNutritionContext,
} from '@/lib/nutrition/coach';
import { getVerifiedSession } from '@/lib/auth/session';
import { recordAnalyticsEvent } from '@/lib/analytics/serverAnalyticsStore';

interface ConfirmedFoodInput {
  name: string;
  lookupQuery?: string;
  weightGrams?: number;
  portionLabel?: string;
  cookingMethod?: string | null;
}

export const dynamic = 'force-dynamic';

export async function GET() {
  const status = getVisionConfigurationStatus();
  return NextResponse.json(
    {
      success: true,
      ...status,
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}

const MAX_BASE64_LENGTH = 8 * 1024 * 1024; // ~6 MB decoded image cap

async function buildNutritionReport(
  mealTitle: string,
  overallConfidence: number,
  cookingMethods: string[],
  recognizedItems: RecognizedFoodItem[],
  userContext?: CoachUserNutritionContext
): Promise<FoodAnalysisResult> {
  const itemBreakdowns: MatchedFoodItemNutrition[] = await Promise.all(
    recognizedItems.map(async (item) => {
      const lookup = await lookupVerifiedNutrition(item.name, item.usda_search_query);
      const weightGrams = item.estimated_weight_grams > 0 ? item.estimated_weight_grams : 100;
      const scaled = lookup.per100g
        ? scaleNutrientBreakdown(lookup.per100g, weightGrams / 100)
        : null;

      return {
        item_name: item.name,
        matched_food_name: lookup.matchedFoodName,
        portion_label: item.estimated_portion_label,
        weight_grams: weightGrams,
        possible_ingredients: item.possible_ingredients,
        cooking_method: item.cooking_method || null,
        confidence: item.confidence,
        data_source: lookup.dataSource,
        fdc_id: lookup.fdcId,
        per_100g: lookup.per100g,
        scaled,
      };
    })
  );

  const totalWeightGrams = Math.round(
    itemBreakdowns.reduce((acc, item) => acc + (item.weight_grams || 0), 0)
  );

  const totals = sumNutrientBreakdowns(itemBreakdowns.map((i) => i.scaled));
  const per100gTotals = computePer100gBreakdown(totals, totalWeightGrams);
  const sources = Array.from(
    new Set(itemBreakdowns.map((i) => i.data_source).filter(Boolean))
  );

  const coach = buildNutritionCoachRecommendations(
    mealTitle,
    totals,
    itemBreakdowns,
    userContext
  );

  return {
    id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    status: 'analyzed',
    meal_title: mealTitle,
    total_weight_grams: totalWeightGrams,
    overall_confidence: overallConfidence,
    cooking_methods: cookingMethods,
    clarification_question: null,
    recognized_items: recognizedItems,
    item_breakdowns: itemBreakdowns,
    totals,
    per_100g_totals: per100gTotals,
    nutrition_sources: sources,
    coach,
    is_estimate_label:
      'Values are estimates combining AI portion recognition with USDA FoodData Central / IFCT reference nutrition data.',
    analyzed_at: new Date().toISOString(),
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { imageBase64, mimeType, confirmedFoods, userContext } = body || {};

    // Record real AI Food Scanner usage event
    const session = await getVerifiedSession(req);
    await recordAnalyticsEvent({
      event_type: 'food_scan',
      user_email: session?.email || null,
      path: '/food-scanner',
    });

    // Flow A: User confirmed or manually specified foods after low-confidence recognition
    if (Array.isArray(confirmedFoods) && confirmedFoods.length > 0) {
      const cleaned: RecognizedFoodItem[] = confirmedFoods
        .filter((f: ConfirmedFoodInput) => f && typeof f.name === 'string' && f.name.trim().length > 0)
        .map((f: ConfirmedFoodInput) => ({
          name: f.name.trim(),
          usda_search_query: (f.lookupQuery || f.name).trim(),
          estimated_portion_label: f.portionLabel?.trim() || `${Math.round(f.weightGrams || 100)} g`,
          estimated_weight_grams:
            typeof f.weightGrams === 'number' && f.weightGrams > 0 ? Math.round(f.weightGrams) : 100,
          possible_ingredients: [],
          cooking_method: f.cookingMethod || null,
          confidence: 100,
        }));

      if (cleaned.length === 0) {
        return NextResponse.json(
          { success: false, error: 'Please provide at least one valid food item name.' },
          { status: 400 }
        );
      }

      const mealTitle = cleaned.map((c) => c.name).join(' + ');
      const cookingMethods = Array.from(
        new Set(cleaned.map((c) => c.cooking_method).filter((m): m is string => Boolean(m)))
      );

      const report = await buildNutritionReport(
        mealTitle,
        100,
        cookingMethods,
        cleaned,
        userContext
      );
      return NextResponse.json({ success: true, data: report });
    }

    // Flow B: Multimodal AI Vision recognition on uploaded/captured food image
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return NextResponse.json(
        { success: false, error: 'A valid food image is required for analysis.' },
        { status: 400 }
      );
    }

    if (imageBase64.length > MAX_BASE64_LENGTH) {
      return NextResponse.json(
        {
          success: false,
          error: 'Image payload is too large. Please capture or upload a smaller image.',
        },
        { status: 413 }
      );
    }

    const allowedMime = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    const resolvedMime =
      typeof mimeType === 'string' && allowedMime.includes(mimeType.toLowerCase())
        ? mimeType.toLowerCase()
        : 'image/jpeg';

    const recognition = await recognizeFoodFromImage(imageBase64, resolvedMime);

    // If AI cannot confidently identify the food, ask the user to confirm instead of inventing values
    if (recognition.needs_confirmation) {
      const confirmationPayload: FoodAnalysisResult = {
        id: `scan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        status: 'needs_confirmation',
        meal_title: recognition.meal_title,
        total_weight_grams: recognition.items.reduce(
          (acc, i) => acc + (i.estimated_weight_grams || 0),
          0
        ),
        overall_confidence: recognition.overall_confidence,
        cooking_methods: recognition.cooking_methods,
        clarification_question: recognition.clarification_question,
        recognized_items: recognition.items,
        item_breakdowns: [],
        totals: createEmptyNutrientBreakdown(),
        per_100g_totals: createEmptyNutrientBreakdown(),
        nutrition_sources: [],
        coach: null,
        is_estimate_label: 'Awaiting user confirmation before nutrition lookup.',
        analyzed_at: new Date().toISOString(),
      };

      return NextResponse.json({ success: true, data: confirmationPayload });
    }

    const report = await buildNutritionReport(
      recognition.meal_title,
      recognition.overall_confidence,
      recognition.cooking_methods,
      recognition.items,
      userContext
    );

    return NextResponse.json({ success: true, data: report });
  } catch (error: any) {
    if (error instanceof VisionConfigError) {
      return NextResponse.json(
        {
          success: false,
          code: error.code,
          error: error.message,
        },
        { status: 503 }
      );
    }

    if (error instanceof VisionUpstreamError) {
      return NextResponse.json(
        {
          success: false,
          code: 'VISION_UPSTREAM_ERROR',
          error: error.message,
        },
        { status: error.status || 502 }
      );
    }

    return NextResponse.json(
      {
        success: false,
        error: error?.message || 'Unexpected error while analyzing food image.',
      },
      { status: 500 }
    );
  }
}
