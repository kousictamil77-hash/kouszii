import fs from 'fs';
import os from 'os';
import path from 'path';
import { FoodLogEntry } from '@/lib/types';

function getStorePath(): string {
  return path.join(os.tmpdir(), 'fitplanner-food-logs.json');
}

function loadStore(): Record<string, FoodLogEntry[]> {
  try {
    const p = getStorePath();
    if (!fs.existsSync(p)) return {};
    const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveStore(data: Record<string, FoodLogEntry[]>): void {
  try {
    fs.writeFileSync(getStorePath(), JSON.stringify(data, null, 2), 'utf8');
  } catch {}
}

export function listServerFoodLogsForUser(email: string): FoodLogEntry[] {
  const key = email.toLowerCase().trim();
  if (!key) return [];
  const store = loadStore();
  return Array.isArray(store[key]) ? store[key] : [];
}

export function upsertServerFoodLogForUser(
  email: string,
  entry: FoodLogEntry
): FoodLogEntry {
  const key = email.toLowerCase().trim();
  const store = loadStore();
  const list = Array.isArray(store[key]) ? store[key] : [];
  const filtered = list.filter((item) => item.id !== entry.id);
  store[key] = [entry, ...filtered];
  saveStore(store);
  return entry;
}

export function updateServerFoodLogForUser(
  email: string,
  id: string,
  patch: Partial<FoodLogEntry>
): FoodLogEntry | null {
  const key = email.toLowerCase().trim();
  const store = loadStore();
  const list = Array.isArray(store[key]) ? store[key] : [];
  const existing = list.find((item) => item.id === id);
  if (!existing) return null;

  const updated: FoodLogEntry = {
    ...existing,
    ...patch,
  };
  store[key] = list.map((item) => (item.id === id ? updated : item));
  saveStore(store);
  return updated;
}

export function deleteServerFoodLogForUser(email: string, id: string): boolean {
  const key = email.toLowerCase().trim();
  const store = loadStore();
  const list = Array.isArray(store[key]) ? store[key] : [];
  const next = list.filter((item) => item.id !== id);
  if (next.length === list.length) return false;
  store[key] = next;
  saveStore(store);
  return true;
}
