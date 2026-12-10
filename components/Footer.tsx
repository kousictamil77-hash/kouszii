import React from 'react';
import Link from 'next/link';
import { Flame, ShieldCheck, Globe, Zap, ArrowUpRight } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-[#34415E]/80 bg-[#151F35]/90 backdrop-blur-xl pt-12 pb-8 text-[#AAB5CC] text-sm mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10">
          {/* Col 1: Brand & Mission */}
          <div className="md:col-span-2 space-y-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#06D6C7] via-[#3B82F6] to-[#8B5CF6] flex items-center justify-center shadow-glow-neon">
                <Flame className="w-4 h-4 text-white" />
              </div>
              <span className="text-lg font-extrabold text-[#F8FAFC] font-heading flex items-center gap-2">
                FitPulse
                <span className="text-[#06D6C7] text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#06D6C7]/12 border border-[#06D6C7]/35">
                  Smart Fitness
                </span>
              </span>
            </div>
            <p className="text-[#AAB5CC] text-sm max-w-md leading-relaxed">
              Empowering peak fitness and nutrition with equipment-free calisthenics, interactive exercise demonstrations, MET calorie telemetry, and AI-powered food analysis.
            </p>
          </div>

          {/* Col 2: Quick Links */}
          <div>
            <h4 className="text-[#F8FAFC] font-bold mb-3 text-xs uppercase tracking-wider">Features</h4>
            <ul className="space-y-2">
              <li>
                <Link href="/exercises" className="hover:text-[#06D6C7] transition-colors">
                  Exercise Library
                </Link>
              </li>
              <li>
                <Link href="/tracker" className="hover:text-[#06D6C7] transition-colors">
                  Workout Tracker &amp; Timer
                </Link>
              </li>
              <li>
                <Link href="/food-scanner" className="hover:text-[#06D6C7] transition-colors">
                  AI Food Scanner
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-[#06D6C7] transition-colors">
                  Progress Analytics
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Tech & Deployment */}
          <div>
            <h4 className="text-[#F8FAFC] font-bold mb-3 text-xs uppercase tracking-wider">Platform</h4>
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-1.5 text-[#F8FAFC]">
                <Zap className="w-3.5 h-3.5 text-[#A3E635]" />
                <span>Next.js 14 App Router</span>
              </div>
              <div className="flex items-center gap-1.5 text-[#F8FAFC]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#06D6C7]" />
                <span>Supabase PostgreSQL + RLS</span>
              </div>
              <div className="flex items-center gap-1.5 text-[#F8FAFC]">
                <Globe className="w-3.5 h-3.5 text-[#8B5CF6]" />
                <span>USDA &amp; AI Nutrition Telemetry</span>
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-[#34415E]/80">
              <Link
                href="/auth/signup"
                className="inline-flex items-center gap-1 text-[#06D6C7] hover:text-[#8B5CF6] text-xs font-bold transition-colors"
              >
                Create Free Account <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-6 border-t border-[#34415E]/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#AAB5CC]">
          <p>© {new Date().getFullYear()} FitPulse. Precision Fitness &amp; Smart Nutrition.</p>
          <div className="flex items-center gap-6">
            <Link href="/exercises" className="hover:text-[#06D6C7] transition-colors">
              Bodyweight Index
            </Link>
            <Link href="/food-scanner" className="hover:text-[#06D6C7] transition-colors">
              Nutrition Hub
            </Link>
            <Link href="/admin/login" className="hover:text-[#FF6685] transition-colors font-semibold">
              Admin Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
