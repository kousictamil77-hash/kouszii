'use client';

import React, { useState, useMemo } from 'react';
import { FoodLogEntry } from '@/lib/types';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Edit3,
  Trash2,
  Check,
  X,
  Utensils,
} from 'lucide-react';

interface ProteinHistoryChartsProps {
  logs: FoodLogEntry[];
  proteinGoalG: number;
  selectedDate: string;
  onSelectDate: (dateStr: string) => void;
  onUpdatePortion: (id: string, newWeightGrams: number) => Promise<void> | void;
  onDeleteLog: (id: string) => Promise<void> | void;
}

type HistoryTab = 'daily' | 'weekly' | 'monthly';

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getLogDateKey(loggedAt: string): string {
  try {
    return new Date(loggedAt).toISOString().split('T')[0];
  } catch {
    return '';
  }
}

function shiftDate(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T12:00:00`);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

export function ProteinHistoryCharts({
  logs,
  proteinGoalG,
  selectedDate,
  onSelectDate,
  onUpdatePortion,
  onDeleteLog,
}: ProteinHistoryChartsProps) {
  const [activeTab, setActiveTab] = useState<HistoryTab>('daily');
  const [selectedMonth, setSelectedMonth] = useState<string>(() => selectedDate.slice(0, 7));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editGrams, setEditGrams] = useState<number>(100);

  // Aggregate logs by YYYY-MM-DD
  const proteinByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const log of logs) {
      const k = getLogDateKey(log.logged_at);
      if (!k) continue;
      const p = log.totals.macronutrients.protein_g || 0;
      map.set(k, Math.round(((map.get(k) || 0) + p) * 10) / 10);
    }
    return map;
  }, [logs]);

  // A. DAILY GRAPH DATA
  const dailyMeals = useMemo(() => {
    return logs
      .filter((l) => getLogDateKey(l.logged_at) === selectedDate)
      .sort((a, b) => new Date(a.logged_at).getTime() - new Date(b.logged_at).getTime());
  }, [logs, selectedDate]);

  const dailyTotalProtein = useMemo(
    () =>
      Math.round(
        dailyMeals.reduce((acc, m) => acc + (m.totals.macronutrients.protein_g || 0), 0) * 10
      ) / 10,
    [dailyMeals]
  );

  // B. WEEKLY GRAPH DATA (7 days ending on selectedDate)
  const weeklyDays = useMemo(() => {
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const arr: { date: string; label: string; protein: number; goalMet: boolean }[] = [];
    for (let i = 6; i >= 0; i--) {
      const dateStr = shiftDate(selectedDate, -i);
      const d = new Date(`${dateStr}T12:00:00`);
      const protein = proteinByDate.get(dateStr) || 0;
      arr.push({
        date: dateStr,
        label: `${dayNames[d.getDay()]} ${d.getDate()}`,
        protein,
        goalMet: protein >= proteinGoalG,
      });
    }
    return arr;
  }, [selectedDate, proteinByDate, proteinGoalG]);

  // C. MONTHLY GRAPH DATA (all days in selectedMonth YYYY-MM)
  const monthlyStats = useMemo(() => {
    const [yearStr, monthStr] = selectedMonth.split('-');
    const year = Number(yearStr) || new Date().getFullYear();
    const monthIndex = (Number(monthStr) || 1) - 1;
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

    const days: { day: number; date: string; protein: number; goalMet: boolean }[] = [];
    let totalSum = 0;
    let loggedDays = 0;
    let goalMetDays = 0;

    for (let day = 1; day <= daysInMonth; day++) {
      const date = `${yearStr}-${monthStr}-${String(day).padStart(2, '0')}`;
      const protein = proteinByDate.get(date) || 0;
      const goalMet = protein >= proteinGoalG;
      if (protein > 0) {
        loggedDays++;
        totalSum += protein;
      }
      if (goalMet) goalMetDays++;
      days.push({ day, date, protein, goalMet });
    }

    const avgDailyProtein =
      loggedDays > 0 ? Math.round((totalSum / loggedDays) * 10) / 10 : 0;
    const consistencyPct =
      loggedDays > 0 ? Math.round((goalMetDays / loggedDays) * 100) : 0;

    return { days, avgDailyProtein, loggedDays, goalMetDays, consistencyPct };
  }, [selectedMonth, proteinByDate, proteinGoalG]);

  const shiftMonth = (delta: number) => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    setSelectedMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };

  const dailyMax = Math.max(proteinGoalG, dailyTotalProtein, 20);
  const weeklyMax = Math.max(proteinGoalG, ...weeklyDays.map((d) => d.protein), 20);
  const monthlyMax = Math.max(proteinGoalG, ...monthlyStats.days.map((d) => d.protein), 20);

  return (
    <section
      id="protein-history"
      className="rounded-3xl glass-panel border border-[#34415E] p-6 sm:p-8 space-y-6"
    >
      {/* Header & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#34415E]/80 pb-5">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#06D6C7]">
            Section 6 • Daily, Weekly &amp; Monthly Analytics
          </span>
          <h2 className="text-2xl font-extrabold text-[#F8FAFC] font-heading flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#06D6C7]" />
            YOUR PROTEIN HISTORY
          </h2>
        </div>

        <div className="inline-flex items-center gap-1 bg-[#101629] p-1.5 rounded-2xl border border-[#34415E] self-start sm:self-auto">
          {(['daily', 'weekly', 'monthly'] as HistoryTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold capitalize transition-all ${
                activeTab === tab
                  ? 'bg-gradient-to-r from-[#06D6C7] to-[#8B5CF6] text-white shadow-glow-neon'
                  : 'text-[#AAB5CC] hover:text-[#F8FAFC]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Date / Month Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {activeTab === 'monthly' ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="p-2 rounded-xl bg-[#151F35] border border-[#34415E] text-[#AAB5CC] hover:text-[#F8FAFC]"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[#151F35] border border-[#34415E] text-xs font-bold text-[#F8FAFC]"
            />
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="p-2 rounded-xl bg-[#151F35] border border-[#34415E] text-[#AAB5CC] hover:text-[#F8FAFC]"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectDate(shiftDate(selectedDate, activeTab === 'weekly' ? -7 : -1))}
              className="p-2 rounded-xl bg-[#151F35] border border-[#34415E] text-[#AAB5CC] hover:text-[#F8FAFC]"
              aria-label="Previous period"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => onSelectDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[#151F35] border border-[#34415E] text-xs font-bold text-[#F8FAFC]"
            />
            <button
              type="button"
              onClick={() => onSelectDate(shiftDate(selectedDate, activeTab === 'weekly' ? 7 : 1))}
              className="p-2 rounded-xl bg-[#151F35] border border-[#34415E] text-[#AAB5CC] hover:text-[#F8FAFC]"
              aria-label="Next period"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="text-xs text-[#AAB5CC]">
          Goal Reference Line: <strong className="text-[#A3E635]">{proteinGoalG} g / day</strong>
        </div>
      </div>

      {/* TAB A: DAILY GRAPH & MEAL LIST */}
      {activeTab === 'daily' && (
        <div className="space-y-6">
          {/* Daily Protein vs Goal Bar */}
          <div className="p-5 rounded-2xl bg-[#101629]/85 border border-[#34415E] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#F8FAFC]">
                Total Protein on {selectedDate}:{' '}
                <span className="text-[#06D6C7] text-sm font-black">{dailyTotalProtein} g</span>
              </span>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  dailyTotalProtein >= proteinGoalG
                    ? 'bg-[#A3E635]/20 text-[#A3E635]'
                    : 'bg-[#151F35] text-[#AAB5CC]'
                }`}
              >
                {dailyTotalProtein >= proteinGoalG
                  ? '✓ Daily Goal Achieved'
                  : `${Math.max(0, Math.round((proteinGoalG - dailyTotalProtein) * 10) / 10)} g remaining`}
              </span>
            </div>

            {dailyMeals.length === 0 ? (
              <p className="text-xs text-[#AAB5CC] py-6 text-center">
                No meals logged on {selectedDate}. Scan a food photo above to add your first meal.
              </p>
            ) : (
              <div className="relative pt-4">
                <div className="h-44 flex items-end gap-3 border-b border-[#34415E] pb-2">
                  {/* Daily Total Summary Bar */}
                  <div className="w-20 shrink-0 flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[11px] font-extrabold text-[#A3E635]">
                      {dailyTotalProtein}g
                    </span>
                    <div className="w-full h-32 bg-[#151F35] rounded-xl flex items-end overflow-hidden border border-[#A3E635]/40">
                      <div
                        className="w-full bg-gradient-to-t from-[#06D6C7] to-[#A3E635] rounded-t-xl transition-all duration-500"
                        style={{
                          height: `${Math.min(100, Math.max(6, Math.round((dailyTotalProtein / dailyMax) * 100)))}%`,
                        }}
                      />
                    </div>
                    <span className="text-[10px] font-bold text-[#A3E635]">Day Total</span>
                  </div>

                  {/* Individual Meal Bars */}
                  {dailyMeals.map((meal) => {
                    const p = meal.totals.macronutrients.protein_g || 0;
                    const pct = Math.min(100, Math.max(8, Math.round((p / dailyMax) * 100)));
                    return (
                      <div
                        key={meal.id}
                        className="flex-1 min-w-[56px] max-w-[96px] flex flex-col items-center gap-1.5 h-full justify-end"
                      >
                        <span className="text-[11px] font-bold text-[#06D6C7]">
                          {p.toFixed(1)}g
                        </span>
                        <div className="w-full h-32 bg-[#151F35] rounded-xl flex items-end overflow-hidden border border-[#34415E]">
                          <div
                            className="w-full bg-gradient-to-t from-[#8B5CF6] to-[#06D6C7] rounded-t-xl transition-all duration-500"
                            style={{ height: `${pct}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-[#AAB5CC] truncate w-full text-center">
                          {meal.food_name}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Logged Meals for Selected Date (with Edit Portion & Remove) */}
          {dailyMeals.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#AAB5CC]">
                Logged Meals ({dailyMeals.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {dailyMeals.map((meal) => {
                  const isEd = editingId === meal.id;
                  const prot = meal.totals.macronutrients.protein_g;
                  const fat = meal.totals.macronutrients.total_fat_g;

                  return (
                    <div
                      key={meal.id}
                      className="p-3.5 rounded-2xl bg-[#151F35]/90 border border-[#34415E] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {meal.image_thumbnail ? (
                          <img
                            src={meal.image_thumbnail}
                            alt={meal.food_name}
                            className="w-12 h-12 rounded-xl object-cover border border-[#34415E] shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl bg-[#101629] border border-[#34415E] text-[#06D6C7] flex items-center justify-center shrink-0">
                            <Utensils className="w-5 h-5" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#F8FAFC] truncate">{meal.food_name}</p>
                          <p className="text-[11px] text-[#AAB5CC]">
                            {meal.weight_grams} g •{' '}
                            <span className="text-[#06D6C7] font-bold">
                              P: {prot !== null ? `${prot.toFixed(1)} g` : 'N/A'}
                            </span>{' '}
                            •{' '}
                            <span className="text-[#FF6685] font-bold">
                              F: {fat !== null ? `${fat.toFixed(1)} g` : 'N/A'}
                            </span>
                          </p>
                        </div>
                      </div>

                      {isEd ? (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <input
                            type="number"
                            min={5}
                            max={5000}
                            value={editGrams}
                            onChange={(e) => setEditGrams(Number(e.target.value))}
                            className="w-16 px-2 py-1 rounded-lg bg-[#101629] border border-[#06D6C7] text-xs text-[#F8FAFC]"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              if (editGrams > 0) await onUpdatePortion(meal.id, editGrams);
                              setEditingId(null);
                            }}
                            className="p-1.5 rounded-lg bg-[#06D6C7] text-[#101629]"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="p-1.5 rounded-lg bg-[#101629] text-[#AAB5CC]"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(meal.id);
                              setEditGrams(meal.weight_grams || 100);
                            }}
                            className="p-1.5 rounded-lg text-[#AAB5CC] hover:text-[#06D6C7]"
                            title="Edit serving weight"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteLog(meal.id)}
                            className="p-1.5 rounded-lg text-[#AAB5CC] hover:text-[#FF6685]"
                            title="Delete entry"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB B: WEEKLY GRAPH (7 Days + Target Highlighting) */}
      {activeTab === 'weekly' && (
        <div className="p-5 rounded-2xl bg-[#101629]/85 border border-[#34415E] space-y-4">
          <div className="flex items-center justify-between text-xs text-[#AAB5CC]">
            <span>7-Day Protein Intake (ending {selectedDate})</span>
            <span className="text-[#A3E635] font-bold">
              {weeklyDays.filter((d) => d.goalMet).length} / 7 days hit goal
            </span>
          </div>

          <div className="h-56 flex items-end justify-between gap-2 pt-4 border-b border-[#34415E] pb-2">
            {weeklyDays.map((day) => {
              const heightPct =
                day.protein > 0
                  ? Math.max(8, Math.round((day.protein / weeklyMax) * 100))
                  : 4;
              return (
                <button
                  key={day.date}
                  type="button"
                  onClick={() => {
                    onSelectDate(day.date);
                    setActiveTab('daily');
                  }}
                  className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group"
                  title={`${day.date}: ${day.protein} g`}
                >
                  <span
                    className={`text-[10px] font-extrabold ${
                      day.goalMet ? 'text-[#A3E635]' : 'text-[#06D6C7]'
                    }`}
                  >
                    {day.protein > 0 ? `${day.protein}g` : '0'}
                  </span>
                  <div className="w-full max-w-[44px] h-40 bg-[#151F35] rounded-xl flex items-end overflow-hidden border border-[#34415E] group-hover:border-[#06D6C7]/60">
                    <div
                      className={`w-full rounded-t-xl transition-all duration-500 ${
                        day.goalMet
                          ? 'bg-gradient-to-t from-[#06D6C7] to-[#A3E635]'
                          : day.protein > 0
                          ? 'bg-gradient-to-t from-[#8B5CF6] to-[#06D6C7]'
                          : 'bg-[#151F35]'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-semibold text-[#AAB5CC] flex items-center gap-0.5">
                    {day.goalMet && <CheckCircle2 className="w-3 h-3 text-[#A3E635]" />}
                    {day.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB C: MONTHLY GRAPH (All Days + Avg + Consistency) */}
      {activeTab === 'monthly' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-2xl bg-[#101629]/85 border border-[#34415E]">
              <span className="block text-[11px] text-[#AAB5CC]">Average Daily Protein</span>
              <strong className="text-2xl font-black text-[#06D6C7] font-heading">
                {monthlyStats.avgDailyProtein} g
              </strong>
            </div>
            <div className="p-4 rounded-2xl bg-[#101629]/85 border border-[#A3E635]/40">
              <span className="block text-[11px] text-[#AAB5CC]">Target Achieved Days</span>
              <strong className="text-2xl font-black text-[#A3E635] font-heading">
                {monthlyStats.goalMetDays} days
              </strong>
            </div>
            <div className="p-4 rounded-2xl bg-[#101629]/85 border border-[#8B5CF6]/40">
              <span className="block text-[11px] text-[#AAB5CC]">Goal Consistency</span>
              <strong className="text-2xl font-black text-[#F8FAFC] font-heading">
                {monthlyStats.consistencyPct}%
              </strong>
              <span className="block text-[10px] text-[#AAB5CC]">
                Across {monthlyStats.loggedDays} active days
              </span>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[#101629]/85 border border-[#34415E] overflow-x-auto">
            <div className="min-w-[620px] h-48 flex items-end gap-1 border-b border-[#34415E] pb-2">
              {monthlyStats.days.map((d) => {
                const heightPct =
                  d.protein > 0
                    ? Math.max(8, Math.round((d.protein / monthlyMax) * 100))
                    : 4;
                return (
                  <button
                    key={d.date}
                    type="button"
                    onClick={() => {
                      onSelectDate(d.date);
                      setActiveTab('daily');
                    }}
                    title={`${d.date}: ${d.protein} g`}
                    className="flex-1 flex flex-col items-center justify-end gap-1 h-full group"
                  >
                    <div className="w-full h-36 bg-[#151F35] rounded-t-md flex items-end overflow-hidden">
                      <div
                        className={`w-full transition-all duration-300 ${
                          d.goalMet
                            ? 'bg-[#A3E635]'
                            : d.protein > 0
                            ? 'bg-[#06D6C7]'
                            : 'bg-transparent'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[9px] text-[#AAB5CC]">{d.day}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
