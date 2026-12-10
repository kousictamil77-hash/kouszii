'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Play,
  Dumbbell,
  Activity,
  ScanLine,
  LayoutDashboard,
  ArrowRight,
  Flame,
  ShieldCheck,
  X,
  Maximize2,
  Sparkles,
  LogIn,
} from 'lucide-react';
import { LocalStore } from '@/lib/storage';
import { syncSupabaseSessionToLocalStore } from '@/lib/authSync';

interface MotivationItem {
  id: string;
  image: string;
  title: string;
  person: string;
  quote: string;
  tag: string;
  aspectClass: string;
  objectPosition?: string;
}

const FEATURED_CHAMPIONS: MotivationItem[] = [
  {
    id: 'ronaldo-strength',
    image: '/images/motivation-ronaldo-pain.jpg',
    title: 'Strength Through Pain',
    person: 'Cristiano Ronaldo',
    quote: 'The pain you feel today will be the strength you feel tomorrow.',
    tag: 'Relentless Discipline',
    aspectClass: 'aspect-[3/4]',
    objectPosition: 'object-top',
  },
  {
    id: 'messi-sacrifice',
    image: '/images/motivation-messi.jpg',
    title: 'Fight For Your Dream',
    person: 'Lionel Messi',
    quote: 'You have to fight to reach your dream. You have to sacrifice and work hard for it.',
    tag: 'Sacrifice & Mastery',
    aspectClass: 'aspect-[4/3]',
    objectPosition: 'object-top',
  },
  {
    id: 'goggins-stay-hard',
    image: '/images/motivation-goggins.jpg',
    title: 'Callus The Mind',
    person: 'David Goggins',
    quote: 'Stay hard when comfort begs you to quit. Outwork your doubts every single day.',
    tag: 'Mental Fortitude',
    aspectClass: 'aspect-square',
    objectPosition: 'object-top',
  },
];

const MINDSET_GALLERY: MotivationItem[] = [
  {
    id: 'ronaldo-discipline',
    image: '/images/motivation-ronaldo-collage.jpg',
    title: 'Stick To The Plan',
    person: 'Cristiano Ronaldo',
    quote: 'Stick to the plan, not your mood. Motivation gets you started — discipline keeps you going.',
    tag: 'Consistency',
    aspectClass: 'aspect-[9/16]',
  },
  {
    id: 'neymar-silence',
    image: '/images/motivation-neymar.jpg',
    title: 'Work In Silence',
    person: 'Neymar Jr.',
    quote: 'Work hard in silence and let your success make the noise. Never lose faith in your grind.',
    tag: 'Quiet Execution',
    aspectClass: 'aspect-[9/16]',
  },
  {
    id: 'no-tomorrow',
    image: '/images/motivation-no-tomorrow.png',
    title: 'There Is No Tomorrow',
    person: 'Championship Mindset',
    quote: 'Treat every set, every rep, and every meal like it matters today — there is no tomorrow.',
    tag: 'Urgency & Focus',
    aspectClass: 'aspect-[16/9]',
  },
];

const PLATFORM_PILLARS = [
  {
    href: '/exercises',
    title: 'Exercise Library',
    description: 'Guided calisthenics movements with real playable exercise video demonstrations.',
    icon: Dumbbell,
  },
  {
    href: '/tracker',
    title: 'Workout Tracker',
    description: 'Live session timer, intensity scaling, and MET-calibrated calorie tracking.',
    icon: Activity,
  },
  {
    href: '/food-scanner',
    title: 'AI Food Scanner',
    description: 'Scan meals with Gemini Vision for instant protein, fat, and daily water goals.',
    icon: ScanLine,
  },
  {
    href: '/dashboard',
    title: 'Performance Analytics',
    description: 'Daily streaks, weekly calorie telemetry, and visual training consistency charts.',
    icon: LayoutDashboard,
  },
];

export function HomeShowcase() {
  const router = useRouter();
  const [hasActiveUser, setHasActiveUser] = useState(false);
  const [activePhoto, setActivePhoto] = useState<MotivationItem | null>(null);

  useEffect(() => {
    const checkProfileFirst = async () => {
      await syncSupabaseSessionToLocalStore();
      if (LocalStore.hasActiveUser() && !LocalStore.isProfileSetupCompleted()) {
        router.replace('/profile');
        return;
      }
      setHasActiveUser(LocalStore.hasActiveUser());
    };
    checkProfileFirst();
    const syncAuth = () => setHasActiveUser(LocalStore.hasActiveUser());
    window.addEventListener('hw-user-changed', syncAuth);
    return () => window.removeEventListener('hw-user-changed', syncAuth);
  }, [router]);

  return (
    <div className="bg-black text-white">
      {/* SECTION 1: HERO WITH UPLOADED BLACK-AND-WHITE GREEK STATUE ("STAY HARD") */}
      <section
        aria-label="FitPulse Hero"
        className="relative w-full min-h-[82vh] sm:min-h-[86vh] lg:min-h-[90vh] bg-black overflow-hidden flex items-end lg:items-center border-b border-white/10"
      >
        {/* Uploaded Statue Hero Background Image (No distortion, cover scaling, desktop center 25%) */}
        <div
          aria-hidden="true"
          className="absolute inset-0 w-full h-full bg-no-repeat bg-cover bg-[position:center_20%] md:bg-[position:center_25%] contrast-[1.08] brightness-[0.95] transition-transform duration-700"
          style={{
            backgroundImage: "url('/images/hero-stay-hard.jpg')",
          }}
        />

        {/* Subtle Black Transparent Overlays for Text Legibility & Seamless Edge Blend */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/35"
        />
        <div
          aria-hidden="true"
          className="hidden lg:block absolute inset-0 bg-gradient-to-r from-black/88 via-black/40 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.78)_100%)]"
        />

        {/* Subtle Minimal Cyan Rim Light */}
        <div
          aria-hidden="true"
          className="absolute -bottom-24 -left-24 w-96 h-96 rounded-full bg-[#06D6C7]/10 blur-[120px] pointer-events-none"
        />

        {/* Hero Typography & Actions */}
        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-44 sm:pt-52 lg:pt-28 pb-12 sm:pb-16 lg:pb-20">
          <div className="max-w-2xl space-y-6 animate-fadeInUp">
            {/* Minimal Monochrome + Cyan Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/75 backdrop-blur-md border border-white/15 text-xs font-bold tracking-[0.22em] uppercase text-zinc-200">
              <span className="w-2 h-2 rounded-full bg-[#06D6C7] shadow-[0_0_10px_#06D6C7]" />
              <span>Discipline • Strength • Endurance</span>
            </div>

            {/* Brand Title */}
            <div className="space-y-3">
              <h1 className="text-5xl sm:text-7xl lg:text-8xl font-black tracking-tighter text-white font-heading leading-[0.92] drop-shadow-[0_6px_28px_rgba(0,0,0,0.9)]">
                FIT<span className="text-[#06D6C7]">PULSE</span>
              </h1>

              {/* Motivational Slogan (leaving backdrop's STAY HARD visibly unobstructed above the statue) */}
              <div className="space-y-1 pt-1">
                <p className="text-xl sm:text-3xl font-black tracking-tight uppercase text-white">
                  BUILD YOUR STRENGTH.
                </p>
                <p className="text-xl sm:text-3xl font-extrabold tracking-tight uppercase text-zinc-300">
                  TRACK YOUR PROGRESS.
                </p>
              </div>
            </div>

            <p className="text-sm sm:text-base text-zinc-300 max-w-lg leading-relaxed bg-black/45 backdrop-blur-sm px-4 py-3 rounded-xl border border-white/10">
              Pure bodyweight mastery, real-time calorie telemetry, and AI food nutrition tracking engineered for relentless daily consistency.
            </p>

            {/* Primary & Secondary CTAs */}
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <Link
                href="/tracker"
                className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-xl bg-white text-black hover:bg-[#06D6C7] hover:text-black font-black text-xs sm:text-sm uppercase tracking-[0.14em] transition-all duration-200 shadow-[0_12px_30px_-8px_rgba(6,214,199,0.45)] hover:-translate-y-0.5 active:scale-95"
              >
                <Play className="w-4 h-4 fill-current" />
                START WORKOUT
              </Link>

              <Link
                href="/exercises"
                className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-xl bg-black/75 backdrop-blur-md text-white border border-white/25 hover:border-[#06D6C7] hover:text-[#06D6C7] font-bold text-xs sm:text-sm uppercase tracking-[0.14em] transition-all duration-200 hover:-translate-y-0.5 active:scale-95"
              >
                <Dumbbell className="w-4 h-4 text-[#06D6C7]" />
                EXPLORE EXERCISES
              </Link>
            </div>

            {/* Subtle Account Shortcut */}
            <div className="pt-1 flex flex-wrap items-center gap-4 text-xs text-zinc-400">
              {hasActiveUser ? (
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 text-zinc-200 hover:text-[#06D6C7] font-semibold transition-colors"
                >
                  <LayoutDashboard className="w-3.5 h-3.5 text-[#06D6C7]" />
                  <span>Open Personal Dashboard</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              ) : (
                <Link
                  href="/auth/login"
                  className="inline-flex items-center gap-1.5 text-zinc-200 hover:text-[#06D6C7] font-semibold transition-colors"
                >
                  <LogIn className="w-3.5 h-3.5 text-[#06D6C7]" />
                  <span>Sign in to save workouts &amp; nutrition logs</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: SUCCESSFUL PEOPLE MOTIVATION GALLERY (Uploaded Athlete & Mindset Photos) */}
      <section className="relative py-16 sm:py-20 bg-gradient-to-b from-black via-[#090B0F] to-[#050608] border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          {/* Header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.24em] text-[#06D6C7]">
                <Flame className="w-3.5 h-3.5" />
                <span>Mindset of Champions</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight text-white font-heading uppercase">
                Outwork Yesterday
              </h2>
              <p className="text-sm text-zinc-400 max-w-xl">
                World-class athletes and relentless performers who built greatness through daily discipline, sacrifice, and zero excuses.
              </p>
            </div>
            <span className="text-xs font-semibold uppercase tracking-widest text-zinc-500">
              Click any poster to expand
            </span>
          </div>

          {/* Primary Athlete Motivation Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {FEATURED_CHAMPIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActivePhoto(item)}
                className="group text-left rounded-2xl bg-[#0C0E13] border border-white/12 hover:border-[#06D6C7]/60 overflow-hidden transition-all duration-300 hover:-translate-y-1.5 shadow-[0_18px_40px_-16px_rgba(0,0,0,0.9)] flex flex-col"
              >
                <div className={`relative w-full ${item.aspectClass} bg-black overflow-hidden`}>
                  <img
                    src={item.image}
                    alt={`${item.person} — ${item.title}`}
                    loading="lazy"
                    className={`w-full h-full object-cover ${item.objectPosition || 'object-center'} grayscale-[35%] group-hover:grayscale-0 group-hover:scale-[1.03] transition-all duration-500`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/15 to-transparent opacity-80" />
                  <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-md border border-white/15 text-[10px] font-bold uppercase tracking-widest text-zinc-200">
                    {item.tag}
                  </div>
                  <div className="absolute top-3 right-3 p-2 rounded-full bg-black/70 border border-white/15 text-zinc-300 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Maximize2 className="w-3.5 h-3.5 text-[#06D6C7]" />
                  </div>
                </div>

                <div className="p-5 space-y-2 flex-1 flex flex-col justify-between bg-gradient-to-b from-[#0E1117] to-black">
                  <div className="space-y-1.5">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[#06D6C7]">
                      {item.person}
                    </div>
                    <h3 className="text-lg font-black text-white tracking-tight">
                      {item.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Secondary Collage Posters & "THERE IS NO TOMORROW" */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
            {MINDSET_GALLERY.slice(0, 2).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActivePhoto(item)}
                className="md:col-span-4 group text-left rounded-2xl bg-[#0C0E13] border border-white/12 hover:border-[#06D6C7]/60 overflow-hidden transition-all duration-300 hover:-translate-y-1 flex flex-col"
              >
                <div className="relative w-full h-[380px] sm:h-[420px] bg-black overflow-hidden flex items-center justify-center">
                  <img
                    src={item.image}
                    alt={`${item.person} — ${item.title}`}
                    loading="lazy"
                    className="w-full h-full object-contain bg-black group-hover:scale-[1.02] transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/80 backdrop-blur-md border border-white/15 text-[10px] font-bold uppercase tracking-widest text-zinc-200">
                    {item.tag}
                  </div>
                </div>
                <div className="p-4 border-t border-white/10 bg-black flex items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[#06D6C7]">
                      {item.person}
                    </div>
                    <div className="text-sm font-bold text-white">{item.title}</div>
                  </div>
                  <Maximize2 className="w-4 h-4 text-zinc-400 group-hover:text-[#06D6C7] shrink-0" />
                </div>
              </button>
            ))}

            {/* Right Column: THERE IS NO TOMORROW Banner + Daily Discipline CTA */}
            <div className="md:col-span-4 flex flex-col gap-6">
              <button
                type="button"
                onClick={() => setActivePhoto(MINDSET_GALLERY[2])}
                className="group text-left rounded-2xl bg-black border border-white/12 hover:border-[#06D6C7]/60 overflow-hidden transition-all duration-300 flex-1 flex flex-col justify-between"
              >
                <div className="relative w-full h-52 sm:h-60 bg-black flex items-center justify-center p-4 overflow-hidden">
                  <img
                    src={MINDSET_GALLERY[2].image}
                    alt="There Is No Tomorrow"
                    loading="lazy"
                    className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="p-5 border-t border-white/10 bg-[#0A0C10] space-y-1.5">
                  <span className="text-[10px] font-extrabold uppercase tracking-widest text-[#06D6C7]">
                    {MINDSET_GALLERY[2].tag}
                  </span>
                  <h3 className="text-base font-black text-white">
                    {MINDSET_GALLERY[2].title}
                  </h3>
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    {MINDSET_GALLERY[2].quote}
                  </p>
                </div>
              </button>

              <div className="rounded-2xl bg-gradient-to-br from-[#12161F] to-black border border-white/12 p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#06D6C7]">
                  <Sparkles className="w-4 h-4" />
                  <span>Turn Motivation Into Output</span>
                </div>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                  Inspiration sparks the session. Logging every workout and gram of protein builds the physique.
                </p>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  <Link
                    href="/tracker"
                    className="px-4 py-2 rounded-lg bg-white text-black hover:bg-[#06D6C7] text-xs font-black uppercase tracking-wider transition-colors"
                  >
                    Log Session
                  </Link>
                  <Link
                    href="/food-scanner"
                    className="px-4 py-2 rounded-lg bg-black border border-white/20 hover:border-[#06D6C7] text-white hover:text-[#06D6C7] text-xs font-bold uppercase tracking-wider transition-colors"
                  >
                    Scan Nutrition
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: CORE FITPULSE SYSTEM PILLARS */}
      <section className="py-14 sm:py-16 bg-[#050608]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-zinc-400">
                <ShieldCheck className="w-3.5 h-3.5 text-[#06D6C7]" />
                <span>Complete Platform Suite</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white font-heading tracking-tight mt-1">
                Everything You Need To Perform
              </h2>
            </div>
            <Link
              href="/exercises"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#06D6C7] hover:text-white transition-colors"
            >
              <span>Browse All Workouts</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {PLATFORM_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <Link
                  key={pillar.href}
                  href={pillar.href}
                  className="group rounded-2xl bg-[#0D1017] border border-white/10 hover:border-[#06D6C7]/55 p-6 transition-all duration-200 hover:-translate-y-1 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-3">
                    <div className="w-11 h-11 rounded-xl bg-white/[0.06] border border-white/10 group-hover:border-[#06D6C7]/50 flex items-center justify-center transition-colors">
                      <Icon className="w-5 h-5 text-[#06D6C7]" />
                    </div>
                    <h3 className="text-lg font-extrabold text-white tracking-tight group-hover:text-[#06D6C7] transition-colors">
                      {pillar.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-300 group-hover:text-[#06D6C7] uppercase tracking-wider">
                    <span>Open</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Lightbox Modal for Expanding Motivational Photos */}
      {activePhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-xl flex items-center justify-center p-4"
          onClick={() => setActivePhoto(null)}
        >
          <div
            className="relative max-w-2xl w-full rounded-2xl bg-[#0B0D12] border border-white/20 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActivePhoto(null)}
              aria-label="Close preview"
              className="absolute top-3 right-3 z-10 p-2 rounded-full bg-black/80 border border-white/20 text-white hover:text-[#06D6C7] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="w-full max-h-[68vh] bg-black flex items-center justify-center overflow-hidden">
              <img
                src={activePhoto.image}
                alt={`${activePhoto.person} — ${activePhoto.title}`}
                className="max-h-[68vh] w-auto object-contain"
              />
            </div>
            <div className="p-5 border-t border-white/10 space-y-1.5">
              <div className="text-xs font-extrabold uppercase tracking-wider text-[#06D6C7]">
                {activePhoto.person} • {activePhoto.tag}
              </div>
              <h3 className="text-lg font-black text-white">{activePhoto.title}</h3>
              <p className="text-sm text-zinc-300">&ldquo;{activePhoto.quote}&rdquo;</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
