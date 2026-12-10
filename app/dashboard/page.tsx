'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DashboardStats, UserProfile } from '@/lib/types';
import { LocalStore } from '@/lib/storage';
import { syncSupabaseSessionToLocalStore } from '@/lib/authSync';
import { calculateSDG3Metrics, calculateBMI } from '@/lib/calculations';
import { StatsCard } from '@/components/StatsCard';
import { ActivityBarChart } from '@/components/Charts/ActivityBarChart';
import { CategoryDistribution } from '@/components/Charts/CategoryDistribution';
import {
  Flame,
  Clock,
  Zap,
  Award,
  HeartHandshake,
  Play,
  Trash2,
  Leaf,
  Activity,
  User,
  Target,
  Sparkles,
  ScanLine
} from 'lucide-react';
import { formatDurationHuman } from '@/lib/calculations';

export default function DashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<DashboardStats>(LocalStore.getDashboardStats());
  const [profile, setProfile] = useState<UserProfile>(LocalStore.getProfile());
  const [isReady, setIsReady] = useState(false);
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(profile.daily_goal_minutes || 30);

  const reloadData = () => {
    const nextStats = LocalStore.getDashboardStats();
    const nextProfile = LocalStore.getProfile();
    setStats(nextStats);
    setProfile(nextProfile);
    setGoalInput(nextProfile.daily_goal_minutes || 30);
  };

  useEffect(() => {
    const initDashboard = async () => {
      await syncSupabaseSessionToLocalStore();

      if (!LocalStore.hasActiveUser()) {
        router.replace('/auth/login');
        return;
      }

      if (!LocalStore.isProfileSetupCompleted()) {
        router.replace('/profile');
        return;
      }

      reloadData();
      setIsReady(true);
    };

    initDashboard();
  }, [router]);

  if (!isReady) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center text-slate-400 text-sm">
        Loading your dashboard...
      </div>
    );
  }

  const handleDeleteLog = async (id: string) => {
    try {
      await fetch(`/api/logs/${id}`, { method: 'DELETE' });
    } catch { }
    LocalStore.deleteLog(id);
    reloadData();
  };

  const handleSaveGoal = () => {
    const updated = { ...profile, daily_goal_minutes: Number(goalInput) || 30 };
    LocalStore.saveProfile(updated);
    setProfile(updated);
    setIsEditingGoal(false);
    reloadData();
  };

  // SDG 3 Analytics
  const sdgMetrics = calculateSDG3Metrics(
    stats.weekly_activity.reduce((acc, d) => acc + d.minutes, 0),
    stats.total_workouts
  );

  const bmiInfo = calculateBMI(profile.weight_kg, profile.height_cm);

  return (
    <div className="relative min-h-screen w-full overflow-hidden">
      {/* Uploaded Dashboard Motivational Background ("DISCIPLINE") */}
      <div aria-hidden="true" className="fixed inset-0 pointer-events-none z-0 bg-black">
        <div
          className="absolute inset-0 w-full h-full bg-no-repeat bg-cover bg-[position:center_30%] md:bg-[position:center_38%] opacity-45 contrast-110"
          style={{ backgroundImage: "url('/images/dashboard-discipline.png')" }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/50 to-[#050608]/95" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(0,0,0,0.82)_100%)]" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">

      {/* Dashboard Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-[#06D6C7]/15 to-[#8B5CF6]/20 border border-[#06D6C7]/40 text-[#06D6C7] text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-[#8B5CF6]" />
            <span>Performance Dashboard</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#F8FAFC] font-heading tracking-tight">
            Welcome back, {profile.full_name || 'Athlete'}!
          </h1>
          <p className="text-[#AAB5CC] text-xs sm:text-sm mt-1">
            Tracking your physical activity, metabolic burn, and long-term health consistency.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/food-scanner"
            className="px-5 py-3 rounded-2xl bg-[#202D49] hover:bg-[#151F35] text-[#F8FAFC] border border-[#34415E] hover:border-[#06D6C7]/60 font-bold text-xs flex items-center gap-2 transition-all hover:-translate-y-0.5"
          >
            <ScanLine className="w-4 h-4 text-[#06D6C7]" />
            Scan Food
          </Link>

          <Link
            href="/tracker"
            className="btn-neon-primary px-6 py-3 rounded-2xl font-extrabold text-xs flex items-center gap-2"
          >
            <Play className="w-4 h-4 fill-current" />
            Start New Workout
          </Link>
        </div>
      </div>

      {/* 4 Core Primary Metric Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatsCard
          title="Daily Streak"
          value={`${stats.current_streak} Days`}
          subtitle="Consecutive habit consistency"
          icon={Zap}
          color="coral"
          trend={`${stats.current_streak >= 3 ? '🔥 On Fire' : 'Building Momentum'}`}
          trendPositive={true}
        />

        <StatsCard
          title="Total Active Time"
          value={`${stats.total_active_minutes}m`}
          subtitle="Cumulative movement"
          icon={Clock}
          color="cyan"
          trend="Equip-Free"
          trendPositive={true}
        />

        <StatsCard
          title="Calories Burned"
          value={`${Math.round(stats.total_calories_burned)} kcal`}
          subtitle="MET-calibrated energy"
          icon={Flame}
          color="lime"
          trend="MET Verified"
          trendPositive={true}
        />

        <StatsCard
          title="Total Workouts"
          value={stats.total_workouts}
          subtitle="Completed sessions"
          icon={Award}
          color="purple"
          trend="Goal: 3x/week"
          trendPositive={true}
        />
      </div>

      {/* Main Charts & Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* 7-Day Activity Chart */}
        <div className="lg:col-span-7 rounded-3xl glass-panel border border-[#34415E] p-6 space-y-4">
          <ActivityBarChart
            data7Days={stats.weekly_activity}
            data4Weeks={stats.activity_4_weeks}
            data12Months={stats.activity_12_months}
          />
        </div>

        {/* Category & Muscle Distribution Chart */}
        <div className="lg:col-span-5 rounded-3xl glass-panel border border-[#34415E] p-6 space-y-4">
          <CategoryDistribution data={stats.category_distribution} />
        </div>
      </div>

      {/* Health & Fitness Telemetry Card */}
      <div className="rounded-3xl glass-panel border border-[#34415E] hover:border-[#06D6C7]/45 transition-colors p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#34415E]/80 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#06D6C7]/20 to-[#8B5CF6]/20 text-[#06D6C7] border border-[#06D6C7]/40 flex items-center justify-center">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-bold text-[#06D6C7] uppercase tracking-wider">Health &amp; Fitness Telemetry</span>
              <h3 className="text-lg font-bold text-[#F8FAFC] font-heading">Preventive Health &amp; Activity Metrics</h3>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {/* Metric 1: WHO Target */}
          <div className="p-4 rounded-2xl bg-[#151F35]/90 border border-[#34415E] space-y-2.5">
            <div className="flex items-center justify-between text-xs text-[#AAB5CC] font-semibold">
              <span>WHO 150-Min Guideline</span>
              <span className="text-[#06D6C7] font-extrabold">{sdgMetrics.whoTargetPercentage}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#101629] overflow-hidden border border-[#34415E]/60">
              <div
                className="h-full bg-gradient-to-r from-[#06D6C7] to-[#8B5CF6] rounded-full transition-all duration-700"
                style={{ width: `${sdgMetrics.whoTargetPercentage}%` }}
              />
            </div>
            <p className="text-[11px] text-[#AAB5CC]">
              Cardiovascular disease risk reduced by up to ~{sdgMetrics.cvdRiskReduction}%.
            </p>
          </div>

          {/* Metric 2: Carbon Saved */}
          <div className="p-4 rounded-2xl bg-[#151F35]/90 border border-[#34415E] space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-[#AAB5CC] font-semibold">
              <Leaf className="w-3.5 h-3.5 text-[#A3E635]" />
              <span>CO2 Footprint Avoided</span>
            </div>
            <div className="text-2xl font-black text-[#F8FAFC] font-heading mt-1">
              ~{sdgMetrics.co2SavedKg} <span className="text-xs font-normal text-[#AAB5CC]">kg CO2</span>
            </div>
            <p className="text-[11px] text-[#AAB5CC]">
              Saved by eliminating vehicle gym commutes.
            </p>
          </div>

          {/* Metric 3: Body Composition */}
          <div className="p-4 rounded-2xl bg-[#151F35]/90 border border-[#34415E] space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-[#AAB5CC] font-semibold">
              <Target className="w-3.5 h-3.5 text-[#8B5CF6]" />
              <span>BMI Body Profile</span>
            </div>
            <div className="text-2xl font-black text-[#F8FAFC] font-heading mt-1">
              {bmiInfo.bmi}{' '}
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#202D49] border border-[#34415E] text-[#06D6C7]">
                {bmiInfo.category}
              </span>
            </div>
            <p className="text-[11px] text-[#AAB5CC]">
              {profile.weight_kg}kg • {profile.height_cm}cm height
            </p>
          </div>
        </div>
      </div>

      {/* Recent Workout History Table */}
      <div className="rounded-3xl glass-panel border border-[#34415E] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-[#F8FAFC] font-heading flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#06D6C7]" />
            Recent Workout Activity
          </h3>
          <Link
            href="/tracker"
            className="text-xs text-[#06D6C7] hover:text-[#8B5CF6] font-bold transition-colors"
          >
            Open Full Tracker →
          </Link>
        </div>

        {stats.recent_logs.length === 0 ? (
          <div className="py-8 text-center text-[#AAB5CC] text-xs">
            No recent activity logged yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-[#34415E] text-[#AAB5CC] uppercase text-[10px] tracking-wider font-semibold">
                <tr>
                  <th className="pb-3">Exercise</th>
                  <th className="pb-3">Category</th>
                  <th className="pb-3">Duration</th>
                  <th className="pb-3">Calories</th>
                  <th className="pb-3">Date</th>
                  <th className="pb-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#34415E]/50 text-[#F8FAFC]">
                {stats.recent_logs.slice(0, 5).map((log) => (
                  <tr key={log.id} className="hover:bg-[#151F35]/60 transition-colors">
                    <td className="py-3 font-bold text-[#F8FAFC]">{log.exercise_name}</td>
                    <td className="py-3">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#151F35] text-[#06D6C7] border border-[#34415E]">
                        {log.category_name || 'Bodyweight'}
                      </span>
                    </td>
                    <td className="py-3 text-[#AAB5CC]">{formatDurationHuman(log.duration_seconds)}</td>
                    <td className="py-3 text-[#A3E635] font-bold">{Math.round(log.calories_burned)} kcal</td>
                    <td className="py-3 text-[#AAB5CC] text-xs">
                      {new Date(log.completed_at).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                      })}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        onClick={() => handleDeleteLog(log.id)}
                        className="p-1.5 rounded-lg text-[#AAB5CC] hover:text-[#FF6685] hover:bg-[#FF6685]/10 transition-colors"
                        title="Delete log"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      </div>
    </div>
  );
}
