'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { LocalStore } from '@/lib/storage';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { UserProfile } from '@/lib/types';
import { calculateBMI } from '@/lib/calculations';
import { 
  User, 
  Mail, 
  Scale, 
  Ruler, 
  Sparkles, 
  CheckCircle, 
  Save, 
  Flame, 
  Target, 
  Activity, 
  Dumbbell, 
  ArrowRight,
  ShieldCheck
} from 'lucide-react';

export default function ProfileSetupPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<UserProfile>(LocalStore.getProfile());
  const [isReady, setIsReady] = useState(false);
  const [saved, setSaved] = useState(false);

  // Editable Profile State
  const [fullName, setFullName] = useState(profile.full_name || '');
  const [email, setEmail] = useState(profile.email || '');
  const [age, setAge] = useState<number>(profile.age || 25);
  const [weightKg, setWeightKg] = useState<number>(profile.weight_kg || 70);
  const [heightCm, setHeightCm] = useState<number>(profile.height_cm || 175);
  const [gender, setGender] = useState<'male' | 'female' | 'other'>(profile.gender || 'male');
  const [fitnessLevel, setFitnessLevel] = useState<'beginner' | 'intermediate' | 'advanced'>(
    profile.fitness_level || 'beginner'
  );
  const [dailyGoalMinutes, setDailyGoalMinutes] = useState<number>(profile.daily_goal_minutes || 30);
  const [dailyCalorieGoal, setDailyCalorieGoal] = useState<number>(profile.daily_calorie_goal || 350);

  useEffect(() => {
    const applyProfileState = (current: UserProfile) => {
      setProfile(current);
      setFullName(current.full_name || '');
      setEmail(current.email || '');
      setAge(current.age || 25);
      setWeightKg(current.weight_kg || 70);
      setHeightCm(current.height_cm || 175);
      setGender(current.gender || 'male');
      setFitnessLevel(current.fitness_level || 'beginner');
      setDailyGoalMinutes(current.daily_goal_minutes || 30);
      setDailyCalorieGoal(current.daily_calorie_goal || 350);
    };

    const loadActiveProfile = async () => {
      if (isSupabaseConfigured()) {
        try {
          const supabase = createClient();
          if (supabase) {
            const { data: { user } } = await supabase.auth.getUser();
            if (user?.email) {
              const activeEmail = LocalStore.getCurrentUserEmail();
              if (!activeEmail || activeEmail !== user.email.toLowerCase().trim()) {
                LocalStore.setCurrentUser(
                  user.email,
                  user.user_metadata?.full_name || user.email.split('@')[0],
                  false
                );
              }
              const local = LocalStore.getProfile();
              const { data: dbProfile } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', user.id)
                .single();

              if (dbProfile && !local.profile_completed) {
                const merged: UserProfile = {
                  ...local,
                  full_name: dbProfile.full_name || local.full_name,
                  weight_kg: Number(dbProfile.weight_kg) || local.weight_kg,
                  height_cm: Number(dbProfile.height_cm) || local.height_cm,
                  fitness_level: dbProfile.fitness_level || local.fitness_level,
                  daily_goal_minutes: Number(dbProfile.daily_goal_minutes) || local.daily_goal_minutes,
                };
                LocalStore.saveProfile(merged);
              }
              applyProfileState(LocalStore.getProfile());
              setIsReady(true);
              return;
            }
          }
        } catch {}
      }

      if (!LocalStore.hasActiveUser()) {
        router.replace('/auth/login');
        return;
      }

      applyProfileState(LocalStore.getProfile());
      setIsReady(true);
    };

    loadActiveProfile();
  }, [router]);

  // Compute live BMR (Mifflin-St Jeor)
  let bmr = Math.round(10 * weightKg + 6.25 * heightCm - 5 * age);
  if (gender === 'male') bmr += 5;
  else if (gender === 'female') bmr -= 161;
  else bmr -= 78;

  // Compute live BMI
  const bmiInfo = calculateBMI(weightKg, heightCm);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const activeEmail = LocalStore.getCurrentUserEmail() || email;
    const updatedProfile: UserProfile = {
      ...profile,
      full_name: fullName.trim() || activeEmail.split('@')[0],
      email: activeEmail,
      age: Number(age),
      weight_kg: Number(weightKg),
      height_cm: Number(heightCm),
      gender: gender,
      fitness_level: fitnessLevel,
      daily_goal_minutes: Number(dailyGoalMinutes),
      daily_calorie_goal: Number(dailyCalorieGoal),
      profile_completed: true,
      updated_at: new Date().toISOString(),
    };

    LocalStore.saveProfile(updatedProfile);
    setProfile(updatedProfile);

    if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        if (supabase) {
          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            await supabase.auth.updateUser({
              data: { full_name: updatedProfile.full_name },
            });
            await supabase.from('profiles').upsert({
              id: user.id,
              email: user.email || updatedProfile.email,
              full_name: updatedProfile.full_name,
              weight_kg: updatedProfile.weight_kg,
              height_cm: updatedProfile.height_cm,
              fitness_level: updatedProfile.fitness_level,
              daily_goal_minutes: updatedProfile.daily_goal_minutes,
              updated_at: updatedProfile.updated_at,
            });
          }
        }
      } catch {}
    }

    setSaved(true);
    setTimeout(() => {
      router.push('/');
    }, 500);
  };

  if (!isReady) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 text-center text-slate-400 text-sm">
        Loading your profile setup...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-[#06D6C7]/15 to-[#8B5CF6]/20 border border-[#06D6C7]/40 text-[#06D6C7] text-xs font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-[#8B5CF6]" />
            <span>{profile.profile_completed ? 'Profile Setup & Settings' : 'Step 1: Initial Profile Setup'}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#F8FAFC] font-heading">
            User Profile & Biometrics
          </h1>
          <p className="text-[#AAB5CC] text-xs sm:text-sm mt-1">
            {profile.profile_completed
              ? 'Customize your physical parameters, daily workout targets, and metabolic calorie goals.'
              : 'Complete your profile setup first to start tracking workouts from day one.'}
          </p>
        </div>

        {profile.profile_completed && (
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <Link
              href="/"
              className="px-5 py-2.5 rounded-xl bg-[#06D6C7] hover:bg-[#06D6C7]/90 text-[#101629] text-xs font-extrabold flex items-center gap-2 transition-colors"
            >
              Go to Overview
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/dashboard"
              className="px-4 py-2.5 rounded-xl bg-[#202D49] hover:bg-[#151F35] border border-[#34415E] hover:border-[#06D6C7]/60 text-[#F8FAFC] text-xs font-bold flex items-center gap-2 transition-colors"
            >
              Dashboard
              <ArrowRight className="w-4 h-4 text-[#06D6C7]" />
            </Link>
          </div>
        )}
      </div>

      {saved && (
        <div className="p-4 rounded-2xl bg-[#A3E635]/12 border border-[#A3E635]/45 text-[#A3E635] text-xs sm:text-sm flex items-center gap-3 animate-fadeIn">
          <CheckCircle className="w-5 h-5 shrink-0" />
          <span>Profile biometrics and daily targets successfully saved!</span>
        </div>
      )}

      {/* Main Profile Setup Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* Live Health Overview Telemetry Card */}
        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-3xl glass-panel border border-[#34415E] p-6 space-y-6">
            <div className="text-center space-y-3">
              <div className="w-20 h-20 mx-auto rounded-full bg-gradient-to-tr from-[#06D6C7] via-[#3B82F6] to-[#8B5CF6] text-white flex items-center justify-center text-3xl font-extrabold shadow-glow-neon">
                {fullName ? fullName[0].toUpperCase() : 'U'}
              </div>
              <div>
                <h3 className="text-lg font-bold text-[#F8FAFC] font-heading">{fullName || 'Athlete'}</h3>
                <p className="text-xs text-[#AAB5CC] truncate">{email || 'No email specified'}</p>
              </div>
              <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold bg-[#8B5CF6]/15 text-[#8B5CF6] border border-[#8B5CF6]/40 capitalize">
                {fitnessLevel} Athlete
              </span>
            </div>

            <div className="border-t border-[#34415E] pt-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#AAB5CC] flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-[#06D6C7]" />
                  BMI Composition
                </span>
                <span className="font-bold px-2.5 py-0.5 rounded-full text-[#06D6C7] bg-[#151F35] border border-[#34415E]">
                  {bmiInfo.bmi} ({bmiInfo.category})
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-[#AAB5CC] flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5 text-[#FF6685]" />
                  Basal Metabolic Rate
                </span>
                <span className="font-bold text-[#F8FAFC]">{bmr} kcal/day</span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-[#AAB5CC] flex items-center gap-1.5">
                  <Target className="w-3.5 h-3.5 text-[#A3E635]" />
                  Daily Workout Goal
                </span>
                <span className="font-bold text-[#A3E635]">{dailyGoalMinutes} Minutes</span>
              </div>
            </div>

            {/* Quick Sit-up & Workout Launch */}
            <div className="pt-2 border-t border-[#34415E] space-y-2">
              <Link
                href="/tracker?exercise=sit-ups"
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#06D6C7]/15 to-[#8B5CF6]/20 hover:from-[#06D6C7]/25 hover:to-[#8B5CF6]/30 text-[#F8FAFC] border border-[#06D6C7]/40 text-xs font-bold flex items-center justify-center gap-2 transition-all"
              >
                <Dumbbell className="w-4 h-4 text-[#06D6C7]" />
                <span>Start Sit-ups Workout</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Profile Settings Form */}
        <div className="lg:col-span-8 rounded-3xl glass-panel border border-[#34415E] p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-2 border-b border-[#34415E] pb-4">
            <User className="w-5 h-5 text-[#06D6C7]" />
            <h2 className="text-lg font-bold text-[#F8FAFC] font-heading">Personal Information & Biometrics</h2>
          </div>

          <form onSubmit={handleSave} className="space-y-6">

            {/* Name & Email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#AAB5CC] mb-1.5">Full Name</label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#AAB5CC] absolute left-3.5 top-3" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-[#F8FAFC] text-xs focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#AAB5CC] mb-1.5">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#AAB5CC] absolute left-3.5 top-3" />
                  <input
                    type="email"
                    required
                    readOnly={Boolean(LocalStore.getCurrentUserEmail())}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="athlete@domain.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-[#F8FAFC] text-xs focus:outline-none read-only:opacity-75 read-only:cursor-not-allowed"
                  />
                </div>
              </div>
            </div>

            {/* Age, Weight, Height, Gender */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#AAB5CC] mb-1.5">Age</label>
                <input
                  type="number"
                  min="12"
                  max="120"
                  required
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-[#F8FAFC] text-xs focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#AAB5CC] mb-1.5">Weight (kg)</label>
                <input
                  type="number"
                  min="30"
                  max="300"
                  step="0.5"
                  required
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-[#F8FAFC] text-xs focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#AAB5CC] mb-1.5">Height (cm)</label>
                <input
                  type="number"
                  min="100"
                  max="250"
                  required
                  value={heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-[#F8FAFC] text-xs focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#AAB5CC] mb-1.5">Gender</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'male' | 'female' | 'other')}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-[#F8FAFC] text-xs focus:outline-none"
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            {/* Fitness Level & Target Goals */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#AAB5CC] mb-1.5">Fitness Level</label>
                <select
                  value={fitnessLevel}
                  onChange={(e) => setFitnessLevel(e.target.value as 'beginner' | 'intermediate' | 'advanced')}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-[#F8FAFC] text-xs focus:outline-none"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#AAB5CC] mb-1.5">Daily Active Target (Mins)</label>
                <input
                  type="number"
                  min="10"
                  max="240"
                  required
                  value={dailyGoalMinutes}
                  onChange={(e) => setDailyGoalMinutes(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-[#F8FAFC] text-xs focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#AAB5CC] mb-1.5">Calorie Target (kcal)</label>
                <input
                  type="number"
                  min="100"
                  max="3000"
                  required
                  value={dailyCalorieGoal}
                  onChange={(e) => setDailyCalorieGoal(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-[#F8FAFC] text-xs focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn-neon-primary w-full py-3.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              Save &amp; Continue to Overview
            </button>
          </form>

        </div>

      </div>

    </div>
  );
}
