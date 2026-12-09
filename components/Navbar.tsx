'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Dumbbell, 
  LayoutDashboard, 
  Activity, 
  HeartHandshake, 
  Flame, 
  Menu, 
  X, 
  PlusCircle,
  User,
  Sparkles,
  LogOut,
  ShieldAlert,
  ScanLine
} from 'lucide-react';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { LocalStore } from '@/lib/storage';

export function Navbar() {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userName, setUserName] = useState<string | null>(null);

  useEffect(() => {
    const loadLocalProfile = () => {
      if (!LocalStore.hasActiveUser()) {
        setUserName(null);
        return;
      }
      const profile = LocalStore.getProfile();
      if (profile?.full_name) {
        setUserName(profile.full_name);
      } else if (profile?.email) {
        setUserName(profile.email.split('@')[0]);
      } else {
        setUserName(null);
      }
    };

    const syncUser = () => {
      if (isSupabaseConfigured()) {
        const supabase = createClient();
        if (supabase) {
          supabase.auth.getUser()
            .then(({ data: { user } }) => {
              if (user?.email) {
                const cleanEmail = user.email.toLowerCase().trim();
                if (LocalStore.getCurrentUserEmail() !== cleanEmail) {
                  LocalStore.setCurrentUser(
                    cleanEmail,
                    user.user_metadata?.full_name || cleanEmail.split('@')[0],
                    false
                  );
                }
                loadLocalProfile();
              } else {
                loadLocalProfile();
              }
            })
            .catch(() => {
              loadLocalProfile();
            });
          return;
        }
      }
      loadLocalProfile();
    };

    syncUser();

    const handleUserChanged = () => loadLocalProfile();
    window.addEventListener('hw-user-changed', handleUserChanged);

    let unsubscribe: (() => void) | undefined;
    if (isSupabaseConfigured()) {
      const supabase = createClient();
      if (supabase) {
        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
          if (session?.user?.email) {
            const cleanEmail = session.user.email.toLowerCase().trim();
            if (LocalStore.getCurrentUserEmail() !== cleanEmail) {
              LocalStore.setCurrentUser(
                cleanEmail,
                session.user.user_metadata?.full_name || cleanEmail.split('@')[0],
                false
              );
            }
            loadLocalProfile();
          } else {
            loadLocalProfile();
          }
        });
        unsubscribe = () => subscription.unsubscribe();
      }
    }

    return () => {
      window.removeEventListener('hw-user-changed', handleUserChanged);
      if (unsubscribe) unsubscribe();
    };
  }, [pathname]);

  const handleSignOut = async () => {
    LocalStore.setCurrentUser(null);
    if (isSupabaseConfigured()) {
      const supabase = createClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
    }
    setUserName(null);
    window.location.href = '/auth/login';
  };

  const navLinks = [
    { href: '/', label: 'Overview', icon: Sparkles },
    { href: '/exercises', label: 'Exercise Library', icon: Dumbbell },
    { href: '/tracker', label: 'Workout Tracker', icon: Activity },
    { href: '/food-scanner', label: 'AI Food Scanner', icon: ScanLine },
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/profile', label: 'Profile', icon: User },
    { href: '/admin', label: 'Admin', icon: ShieldAlert },
  ];

  const isActive = (path: string) => {
    if (path === '/' && pathname === '/') return true;
    if (path !== '/' && pathname.startsWith(path)) return true;
    return false;
  };

  return (
    <header className="sticky top-0 z-50 w-full px-2 sm:px-4 pt-2 sm:pt-3">
      <div className="max-w-7xl mx-auto rounded-2xl bg-[#151F35]/80 backdrop-blur-2xl border border-[#34415E]/85 shadow-[0_12px_32px_-10px_rgba(6,214,199,0.22)] px-3 sm:px-5 h-16 flex items-center justify-between transition-all">
        
        {/* Brand Logo */}
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#06D6C7] via-[#3B82F6] to-[#8B5CF6] flex items-center justify-center shadow-glow-neon group-hover:scale-105 transition-transform">
              <Flame className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-[#F8FAFC] flex items-center gap-1.5 font-heading">
                FitPulse
              </span>
              <span className="block text-[10px] text-[#06D6C7] font-semibold -mt-1 tracking-widest uppercase">Smart Fitness</span>
            </div>
          </Link>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-1 bg-[#101629]/55 p-1 rounded-xl border border-[#34415E]/60">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 ${
                  active
                    ? 'bg-gradient-to-r from-[#06D6C7]/20 to-[#8B5CF6]/25 text-[#F8FAFC] border border-[#06D6C7]/50 shadow-[0_0_16px_-4px_rgba(6,214,199,0.45)]'
                    : 'text-[#AAB5CC] hover:text-[#F8FAFC] hover:bg-[#202D49]/80 border border-transparent'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#06D6C7]' : 'text-[#AAB5CC]'}`} />
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right CTA / Auth Status */}
        <div className="hidden lg:flex items-center gap-2.5">
          <Link
            href="/tracker"
            className="btn-neon-primary flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider"
          >
            <PlusCircle className="w-4 h-4" />
            Start Workout
          </Link>

          {userName ? (
            <div className="flex items-center gap-2">
              <Link
                href="/profile"
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#F8FAFC] bg-[#202D49]/90 border border-[#34415E] hover:border-[#06D6C7]/60 transition-colors"
                title="Profile Settings"
              >
                <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-[#06D6C7]/30 to-[#8B5CF6]/30 text-[#06D6C7] border border-[#06D6C7]/40 flex items-center justify-center text-xs font-bold">
                  {userName[0].toUpperCase()}
                </div>
                <span className="max-w-[110px] truncate">{userName}</span>
              </Link>
              <button
                onClick={handleSignOut}
                className="p-2 rounded-xl text-[#AAB5CC] hover:text-[#FF6685] hover:bg-[#FF6685]/10 border border-transparent hover:border-[#FF6685]/30 transition-colors"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/auth/login"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-[#F8FAFC] bg-[#202D49]/85 hover:bg-[#202D49] border border-[#34415E] hover:border-[#06D6C7]/50 transition-colors"
            >
              <User className="w-3.5 h-3.5 text-[#06D6C7]" />
              Sign In
            </Link>
          )}
        </div>

        {/* Mobile / Tablet Menu Button */}
        <div className="flex lg:hidden items-center gap-2">
          <Link
            href="/tracker"
            className="btn-neon-primary px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1"
          >
            <PlusCircle className="w-4 h-4" />
            <span className="hidden sm:inline">Workout</span>
          </Link>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl text-[#AAB5CC] hover:text-[#F8FAFC] hover:bg-[#202D49] border border-[#34415E]/80 focus:outline-none transition-colors"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden mt-2 max-w-7xl mx-auto rounded-2xl border border-[#34415E] bg-[#151F35]/95 backdrop-blur-2xl px-4 pt-3 pb-5 space-y-2 shadow-glass animate-fadeInUp">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  active
                    ? 'bg-gradient-to-r from-[#06D6C7]/20 to-[#8B5CF6]/25 text-[#F8FAFC] border border-[#06D6C7]/50'
                    : 'text-[#AAB5CC] hover:bg-[#202D49] hover:text-[#F8FAFC]'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-[#06D6C7]' : 'text-[#AAB5CC]'}`} />
                {link.label}
              </Link>
            );
          })}

          <div className="pt-3 border-t border-[#34415E] flex flex-col gap-2">
            <Link
              href="/tracker"
              onClick={() => setMobileMenuOpen(false)}
              className="btn-neon-primary flex items-center justify-center gap-2 w-full py-3 rounded-xl text-sm font-extrabold"
            >
              <PlusCircle className="w-4 h-4" />
              Start Workout
            </Link>

            {userName ? (
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleSignOut();
                }}
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-sm font-semibold text-[#FF6685] bg-[#FF6685]/10 border border-[#FF6685]/30 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            ) : (
              <Link
                href="/auth/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-sm font-semibold text-[#F8FAFC] bg-[#202D49] border border-[#34415E]"
              >
                <User className="w-4 h-4 text-[#06D6C7]" />
                Sign In / Sign Up
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
