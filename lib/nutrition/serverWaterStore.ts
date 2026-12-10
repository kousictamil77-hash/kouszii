import fs from 'fs';
import os from 'os';
import path from 'path';
import { WaterIntakeEntry } from '@/lib/types';

interface UserWaterState {
  dailyGoalMl: number;
  entries: WaterIntakeEntry[];
}

function getStorePath(): string {
  return path.join(os.tmpdir(), 'fitplanner-water-logs.json');
}

function loadStore(): Record<string, UserWaterState> {
  try {
    const p = getStorePath();
    if (!fs.existsSync(p)) return {};
    const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveStore(data: Record<string, UserWaterState>): void {
  try {
    fs.writeFileSync(getStorePath(), JSON.stringify(data, null, 2), 'utf8');
  } catch {}
}

function getOrCreateUserState(
  store: Record<string, UserWaterState>,
  email: string
): UserWaterState {
  const key = email.toLowerCase().trim();
  if (!store[key]) {
    store[key] = { dailyGoalMl: 3000, entries: [] };
  }
  return store[key];
}

export function getServerWaterState(email: string, date?: string): {
  dailyGoalMl: number;
  entries: WaterIntakeEntry[];
} {
  const store = loadStore();
  const state = getOrCreateUserState(store, email);
  const filtered = date
    ? state.entries.filter((e) => e.date === date)
    : state.entries;
  return {
    dailyGoalMl: state.dailyGoalMl || 3000,
    entries: filtered,
  };
}

export function addServerWaterEntry(
  email: string,
  userId: string,
  entry: { id?: string; date: string; amount_ml: number; logged_at?: string }
): WaterIntakeEntry {
  const store = loadStore();
  const state = getOrCreateUserState(store, email);
  const id =
    entry.id && entry.id.trim()
      ? entry.id.trim()
      : `water-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

  const deduped = state.entries.filter((e) => e.id !== id);
  const created: WaterIntakeEntry = {
    id,
    user_id: userId,
    date: entry.date,
    amount_ml: Math.max(50, Math.min(5000, Math.round(entry.amount_ml))),
    logged_at: entry.logged_at || new Date().toISOString(),
  };
  state.entries = [created, ...deduped];
  saveStore(store);
  return created;
}

export function updateServerWaterEntryOrGoal(
  email: string,
  params: { id?: string; amount_ml?: number; dailyGoalMl?: number }
): { updatedEntry?: WaterIntakeEntry | null; dailyGoalMl: number } {
  const store = loadStore();
  const state = getOrCreateUserState(store, email);

  if (typeof params.dailyGoalMl === 'number' && params.dailyGoalMl >= 500) {
    state.dailyGoalMl = Math.min(8000, Math.round(params.dailyGoalMl));
  }

  let updatedEntry: WaterIntakeEntry | null = null;
  if (params.id && typeof params.amount_ml === 'number' && params.amount_ml > 0) {
    const cleanAmt = Math.max(10, Math.min(5000, Math.round(params.amount_ml)));
    state.entries = state.entries.map((e) => {
      if (e.id === params.id) {
        updatedEntry = { ...e, amount_ml: cleanAmt };
        return updatedEntry;
      }
      return e;
    });
  }

  saveStore(store);
  return { updatedEntry, dailyGoalMl: state.dailyGoalMl };
}

export function deleteServerWaterEntry(email: string, id: string): boolean {
  const store = loadStore();
  const state = getOrCreateUserState(store, email);
  const next = state.entries.filter((e) => e.id !== id);
  if (next.length === state.entries.length) return false;
  state.entries = next;
  saveStore(store);
  return true;
}
