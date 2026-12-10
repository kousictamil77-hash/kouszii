'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Exercise, ProgressLog, DashboardStats } from '@/lib/types';
import { INITIAL_EXERCISES } from '@/lib/mockData';
import { LocalStore } from '@/lib/storage';
import { syncSupabaseSessionToLocalStore } from '@/lib/authSync';
import { ActiveWorkoutSession } from '@/components/ActiveWorkoutSession';
import { QuickLogModal } from '@/components/QuickLogModal';
import { 
  Play, 
  PlusCircle, 
  Flame, 
  Clock, 
  CheckCircle2, 
  Trash2, 
  Activity, 
  Sparkles,
  Dumbbell,
  Target,
  Share2
} from 'lucide-react';
import { formatDurationHuman } from '@/lib/calculations';

export default function TrackerPage() {
  const router = useRouter();
  const [activeSessionExercise, setActiveSessionExercise] = useState<Exercise | null>(null);
  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const [selectedQuickExercise, setSelectedQuickExercise] = useState<Exercise | null>(null);
  const [stats, setStats] = useState<DashboardStats>(LocalStore.getDashboardStats());
  const [isReady, setIsReady] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);

  const refreshData = () => {
    setStats(LocalStore.getDashboardStats());
  };

  useEffect(() => {
    const initTracker = async () => {
      await syncSupabaseSessionToLocalStore();

      if (!LocalStore.hasActiveUser()) {
        router.replace('/auth/login');
        return;
      }

      if (!LocalStore.isProfileSetupCompleted()) {
        router.replace('/profile');
        return;
      }

      refreshData();
      setIsReady(true);
    };

    initTracker();
  }, [router]);

  if (!isReady) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center text-slate-400 text-sm">
        Loading workout tracker...
      </div>
    );
  }

  const handleWorkoutSaved = (log: ProgressLog) => {
    refreshData();
    setSuccessToast(`Logged ${log.exercise_name} (${Math.round(log.calories_burned)} kcal burned)!`);
    setTimeout(() => setSuccessToast(null), 4000);
  };

  const handleDeleteLog = async (id: string) => {
    try {
      await fetch(`/api/logs/${id}`, { method: 'DELETE' });
    } catch {}
    LocalStore.deleteLog(id);
    refreshData();
  };

  const handleShareLog = (log: ProgressLog) => {
    try {
      const dataStr = JSON.stringify(log);
      const base64 = btoa(dataStr);
      const url = `${window.location.origin}/share/${encodeURIComponent(base64)}`;
      navigator.clipboard.writeText(url);
      setSuccessToast('Shareable link copied to clipboard!');
    } catch (e) {
      console.error('Failed to generate share link', e);
    }
  };

  const handleLaunchSession = (exercise: Exercise) => {
    setActiveSessionExercise(exercise);
  };

  const handleOpenQuickLog = (exercise?: Exercise) => {
    if (exercise) setSelectedQuickExercise(exercise);
    setQuickLogOpen(true);
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden">
      {/* Uploaded Workout Tracker Motivational Background ("YOUR MIND IS YOUR ONLY LIMIT.") */}
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-0 bg-black">
        <div
          className="absolute inset-0 w-full h-full bg-no-repeat bg-cover bg-[position:center_20%] md:bg-[position:center_25%] opacity-45 contrast-110"
          style={{ backgroundImage: "url('/images/tracker-spartan-limit.png')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/48 to-[#050608]/95" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(0,0,0,0.82)_100%)]" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Toast Alert */}
      {successToast && (
        <div className="fixed top-20 right-6 z-50 p-4 rounded-2xl bg-[#151F35] border border-[#06D6C7] text-[#F8FAFC] shadow-glow-cyan flex items-center gap-3 animate-fadeIn">
          <CheckCircle2 className="w-5 h-5 text-[#A3E635] shrink-0" />
          <span className="text-xs sm:text-sm font-semibold">{successToast}</span>
        </div>
      )}

      {/* Header & Launcher */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-[#06D6C7]/15 to-[#8B5CF6]/20 border border-[#06D6C7]/40 text-[#06D6C7] text-xs font-bold">
            <Activity className="w-3.5 h-3.5 text-[#8B5CF6]" />
            <span>Interactive Workout Telemetry</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#F8FAFC] font-heading">
            Workout Session Tracker
          </h1>
          <p className="text-[#AAB5CC] text-sm max-w-xl">
            Start a live stopwatch session with audio cues or log completed bodyweight workouts.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => handleOpenQuickLog()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#202D49] hover:bg-[#151F35] text-[#F8FAFC] text-xs font-bold border border-[#34415E] hover:border-[#06D6C7]/50 transition-all"
          >
            <PlusCircle className="w-4 h-4 text-[#06D6C7]" />
            Manual Entry
          </button>

          <button
            onClick={() => handleLaunchSession(INITIAL_EXERCISES[0])}
            className="btn-neon-primary flex items-center gap-2 px-5 py-2.5 rounded-xl font-extrabold text-xs"
          >
            <Play className="w-4 h-4 fill-current" />
            Start Workout
          </button>
        </div>
      </div>

      {/* Today's Goal Progress Bar */}
      <div className="rounded-3xl glass-panel border border-[#34415E] p-6 shadow-glass">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#06D6C7]/20 to-[#8B5CF6]/20 text-[#06D6C7] border border-[#06D6C7]/40 flex items-center justify-center font-bold">
              <Target className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#AAB5CC]">Daily Activity Goal</span>
              <div className="text-xl font-extrabold text-[#F8FAFC] mt-0.5">
                {stats.today_minutes} of {stats.daily_goal_minutes} Minutes Completed
              </div>
            </div>
          </div>

          <div className="text-right flex items-center sm:block gap-3">
            <span className="text-2xl font-black text-[#06D6C7] font-heading">
              {stats.daily_goal_progress_pct}%
            </span>
            <span className="text-xs text-[#AAB5CC] sm:block">of {stats.daily_goal_minutes}m Goal</span>
          </div>
        </div>

        {/* Bar */}
        <div className="mt-4 w-full h-3 rounded-full bg-[#101629] overflow-hidden border border-[#34415E]/70">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#06D6C7] via-[#3B82F6] to-[#8B5CF6] transition-all duration-700 shadow-glow-cyan"
            style={{ width: `${stats.daily_goal_progress_pct}%` }}
          />
        </div>
      </div>

      {/* Quick Launch Cards (Pick an Exercise to Start) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#F8FAFC] font-heading flex items-center gap-2">
            <Dumbbell className="w-5 h-5 text-[#06D6C7]" />
            Choose Exercise for Live Timer
          </h2>
          <span className="text-xs text-[#AAB5CC]">Click any card to start session</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {INITIAL_EXERCISES.slice(0, 4).map((ex) => (
            <div
              key={ex.id}
              onClick={() => handleLaunchSession(ex)}
              className="group cursor-pointer rounded-2xl glass-panel glass-panel-hover p-4 border border-[#34415E]"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#06D6C7]/15 text-[#06D6C7] border border-[#06D6C7]/40">
                  {ex.difficulty}
                </span>
                <span className="text-xs text-[#A3E635] font-semibold">~{ex.calories_per_minute_est} kcal/m</span>
              </div>

              <h3 className="text-sm font-bold text-[#F8FAFC] group-hover:text-[#06D6C7] transition-colors">
                {ex.name}
              </h3>

              <div className="mt-4 pt-3 border-t border-[#34415E]/80 flex items-center justify-between text-xs text-[#06D6C7] font-bold">
                <span>Start Session</span>
                <Play className="w-3.5 h-3.5 fill-current" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Workout History / Logs Table */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#F8FAFC] font-heading flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#8B5CF6]" />
            Recent Session Logs
          </h2>
          <span className="text-xs text-[#AAB5CC]">{stats.recent_logs.length} logged workouts</span>
        </div>

        {stats.recent_logs.length === 0 ? (
          <div className="rounded-3xl glass-panel border border-[#34415E] p-10 text-center space-y-3">
            <Activity className="w-10 h-10 text-[#8B5CF6] mx-auto" />
            <h3 className="text-base font-bold text-[#F8FAFC]">No workouts recorded yet</h3>
            <p className="text-xs text-[#AAB5CC]">Click &ldquo;Start Workout&rdquo; above to log your first exercise.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-3xl glass-panel border border-[#34415E]">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-[#34415E] bg-[#151F35]/85 text-[#AAB5CC] uppercase text-[10px] tracking-wider font-semibold">
                <tr>
                  <th className="px-5 py-4">Exercise</th>
                  <th className="px-5 py-4">Category</th>
                  <th className="px-5 py-4">Duration</th>
                  <th className="px-5 py-4">Calories</th>
                  <th className="px-5 py-4">Volume</th>
                  <th className="px-5 py-4">Date</th>
                  <th className="px-5 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#34415E]/50 text-[#F8FAFC]">
                {stats.recent_logs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#151F35]/60 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-[#F8FAFC]">{log.exercise_name}</td>
                    <td className="px-5 py-3.5">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#151F35] text-[#06D6C7] border border-[#34415E]">
                        {log.category_name || 'Bodyweight'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-[#AAB5CC]">{formatDurationHuman(log.duration_seconds)}</td>
                    <td className="px-5 py-3.5 font-bold text-[#A3E635] flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5 text-[#FF6685]" />
                      {Math.round(log.calories_burned)} kcal
                    </td>
                    <td className="px-5 py-3.5 text-[#AAB5CC]">
                      {log.sets_completed} sets ({log.reps_completed} reps)
                    </td>
                    <td className="px-5 py-3.5 text-[#AAB5CC] text-xs">
                      {new Date(log.completed_at).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="px-5 py-3.5 text-right flex items-center justify-end gap-1">
                      <button
                        onClick={() => handleShareLog(log)}
                        className="p-1.5 rounded-lg text-[#AAB5CC] hover:text-[#06D6C7] hover:bg-[#06D6C7]/10 transition-colors"
                        title="Share log"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteLog(log.id)}
                        className="p-1.5 rounded-lg text-[#AAB5CC] hover:text-[#FF6685] hover:bg-[#FF6685]/10 transition-colors"
                        title="Delete log"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Active Session Runner Modal */}
      {activeSessionExercise && (
        <ActiveWorkoutSession
          exercise={activeSessionExercise}
          onClose={() => setActiveSessionExercise(null)}
          onWorkoutSaved={handleWorkoutSaved}
        />
      )}

      {/* Quick Manual Log Modal */}
      <QuickLogModal
        isOpen={quickLogOpen}
        onClose={() => {
          setQuickLogOpen(false);
          setSelectedQuickExercise(null);
        }}
        onWorkoutSaved={handleWorkoutSaved}
        initialExercise={selectedQuickExercise}
      />
      </div>
    </div>
  );
}
