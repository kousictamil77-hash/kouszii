import fs from 'fs';
import os from 'os';
import path from 'path';
import { INITIAL_EXERCISES } from '@/lib/mockData';
import { Exercise } from '@/lib/types';
import { VERIFIED_REFERENCE_FOODS } from '@/lib/nutrition/indianAndCommonFoods';

export interface CustomNutritionFoodRow {
  id: string;
  name: string;
  calories_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
  source: string;
  isCustom?: boolean;
}

interface PersistedContentState {
  exercises: Exercise[];
  customFoods: CustomNutritionFoodRow[];
}

function getContentStorePath(): string {
  return path.join(os.tmpdir(), 'fitplanner-content-store.json');
}

function loadContentState(): PersistedContentState {
  try {
    const p = getContentStorePath();
    if (fs.existsSync(p)) {
      const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
      return {
        exercises:
          Array.isArray(parsed?.exercises) && parsed.exercises.length > 0
            ? parsed.exercises
            : [...INITIAL_EXERCISES],
        customFoods: Array.isArray(parsed?.customFoods) ? parsed.customFoods : [],
      };
    }
  } catch {}
  return { exercises: [...INITIAL_EXERCISES], customFoods: [] };
}

function saveContentState(state: PersistedContentState): void {
  try {
    fs.writeFileSync(getContentStorePath(), JSON.stringify(state), 'utf8');
  } catch {}
}

export function listManagedExercises(): Exercise[] {
  return loadContentState().exercises;
}

export function addManagedExercise(input: Partial<Exercise>): Exercise {
  const state = loadContentState();
  const slug =
    input.slug?.trim() ||
    String(input.name || 'custom-exercise')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

  const created: Exercise = {
    id: input.id || `ex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    category_id: input.category_id || 'c0000000-0000-0000-0000-000000000001',
    name: String(input.name || 'Custom Exercise').trim(),
    slug,
    description: String(input.description || 'Admin added exercise.').trim(),
    difficulty: input.difficulty || 'beginner',
    target_muscles: Array.isArray(input.target_muscles) ? input.target_muscles : ['Full Body'],
    met_multiplier: Number(input.met_multiplier) || 5.0,
    recommended_reps: Number(input.recommended_reps) || 12,
    recommended_sets: Number(input.recommended_sets) || 3,
    recommended_duration_seconds: Number(input.recommended_duration_seconds) || 45,
    instructions: Array.isArray(input.instructions) ? input.instructions : [],
    form_tips: Array.isArray(input.form_tips) ? input.form_tips : [],
    calories_per_minute_est: Number(input.calories_per_minute_est) || 7.0,
    image_url: input.image_url || undefined,
    video_url: input.video_url || undefined,
    created_at: new Date().toISOString(),
  };

  state.exercises = [created, ...state.exercises.filter((e) => e.id !== created.id)];
  saveContentState(state);
  return created;
}

export function updateManagedExercise(
  id: string,
  patch: Partial<Exercise>
): Exercise | null {
  const state = loadContentState();
  let updated: Exercise | null = null;
  state.exercises = state.exercises.map((ex) => {
    if (ex.id !== id) return ex;
    updated = {
      ...ex,
      ...(typeof patch.name === 'string' && patch.name.trim() ? { name: patch.name.trim() } : {}),
      ...(typeof patch.description === 'string' ? { description: patch.description.trim() } : {}),
      ...(patch.difficulty ? { difficulty: patch.difficulty } : {}),
      ...(patch.category_id ? { category_id: patch.category_id } : {}),
      ...(typeof patch.calories_per_minute_est === 'number'
        ? { calories_per_minute_est: patch.calories_per_minute_est }
        : {}),
      ...(patch.image_url !== undefined ? { image_url: patch.image_url } : {}),
      ...(patch.video_url !== undefined ? { video_url: patch.video_url } : {}),
    };
    return updated;
  });
  if (updated) saveContentState(state);
  return updated;
}

export function deleteManagedExercise(id: string): boolean {
  const state = loadContentState();
  const next = state.exercises.filter((ex) => ex.id !== id);
  if (next.length === state.exercises.length) return false;
  state.exercises = next;
  saveContentState(state);
  return true;
}

export function listAdminNutritionCatalog(): CustomNutritionFoodRow[] {
  const state = loadContentState();
  const builtin: CustomNutritionFoodRow[] = VERIFIED_REFERENCE_FOODS.map((f, idx) => ({
    id: `ref-${idx}`,
    name: f.canonicalName,
    calories_per_100g: f.per100g.macronutrients.calories_kcal ?? 0,
    protein_per_100g: f.per100g.macronutrients.protein_g ?? 0,
    carbs_per_100g: f.per100g.macronutrients.carbs_g ?? 0,
    fat_per_100g: f.per100g.macronutrients.total_fat_g ?? 0,
    source: f.source,
    isCustom: false,
  }));
  return [...state.customFoods, ...builtin];
}

export function addCustomNutritionFood(input: {
  name: string;
  calories_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
}): CustomNutritionFoodRow {
  const state = loadContentState();
  const created: CustomNutritionFoodRow = {
    id: `custom-food-${Date.now()}`,
    name: input.name.trim(),
    calories_per_100g: Number(input.calories_per_100g) || 0,
    protein_per_100g: Number(input.protein_per_100g) || 0,
    carbs_per_100g: Number(input.carbs_per_100g) || 0,
    fat_per_100g: Number(input.fat_per_100g) || 0,
    source: 'Admin Verified Custom Entry',
    isCustom: true,
  };
  state.customFoods = [created, ...state.customFoods];
  saveContentState(state);
  return created;
}

export function deleteCustomNutritionFood(id: string): boolean {
  const state = loadContentState();
  const next = state.customFoods.filter((f) => f.id !== id);
  if (next.length === state.customFoods.length) return false;
  state.customFoods = next;
  saveContentState(state);
  return true;
}
