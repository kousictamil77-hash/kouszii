'use client';

import React, { useState, useEffect, useRef } from 'react';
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
  const [sessionRole, setSessionRole] = useState<'user' | 'admin' | null>(null);
  const [adminDisplayName, setAdminDisplayName] = useState<string | null>(null);
  const lastTrackedPathRef = useRef<string | null>(null);

  useEffect(() => {
    if (pathname && lastTrackedPathRef.current !== pathname) {
      lastTrackedPathRef.current = pathname;
      const email = LocalStore.getCurrentUserEmail();
      fetch('/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event_type: 'page_view',
          path: pathname,
          ...(email ? { user_email: email } : {}),
        }),
      }).catch(() => {});
    }
  }, [pathname]);

  useEffect(() => {
    let cancelled = false;

    const loadServerSession = async () => {
      try {
        const res = await fetch('/api/auth/session', { cache: 'no-store' });
        const data = await res.json().catch(() => null);
        if (cancelled) return;
        if (data?.authenticated && data?.user) {
          setSessionRole(data.user.role === 'admin' ? 'admin' : 'user');
          if (data.user.role === 'admin') {
            setAdminDisplayName(data.user.full_name || data.user.email || 'Admin');
          } else {
            setAdminDisplayName(null);
          }
        } else {
          setSessionRole(null);
          setAdminDisplayName(null);
        }
      } catch {
        if (!cancelled) {
          setSessionRole(null);
          setAdminDisplayName(null);
        }
      }
    };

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
      loadServerSession();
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

    const handleUserChanged = () => {
      loadLocalProfile();
      loadServerSession();
    };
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
      cancelled = true;
      window.removeEventListener('hw-user-changed', handleUserChanged);
      if (unsubscribe) unsubscribe();
    };
  }, [pathname]);

  const handleSignOut = async () => {
    const wasAdmin = sessionRole === 'admin';
    try {
      await fetch(wasAdmin ? '/api/admin/logout' : '/api/auth/logout', { method: 'POST' });
    } catch {}
    LocalStore.setCurrentUser(null);
    if (isSupabaseConfigured()) {
      const supabase = createClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
    }
    setUserName(null);
    setSessionRole(null);
    setAdminDisplayName(null);
    window.location.href = wasAdmin ? '/admin/login' : '/auth/login';
  };

  const navLinks = [
    { href: '/', label: 'Overview', icon: Sparkles },
    { href: '/exercises', label: 'Exercise Library', icon: Dumbbell },
    { href: '/tracker', label: 'Workout Tracker', icon: Activity },
    { href: '/food-scanner', label: 'AI Food Scanner', icon: ScanLine },
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    ...(sessionRole === 'admin'
      ? [{ href: '/admin', label: 'ADMIN', icon: ShieldAlert }]
      : sessionRole === null
      ? [{ href: '/admin/login', label: 'Admin', icon: ShieldAlert }]
      : []),
    { href: '/profile', label: 'Profile', icon: User },
  ];

  const activeAccountLabel =
    sessionRole === 'admin' ? adminDisplayName || 'Administrator' : userName;

  const isActive = (path: string) => {
    if (path === '/' && pathname === '/') return true;
    if (path !== '/' && pathname.startsWith(path)) return true;
    return false;
  };

  return (
    <header className="sticky top-0 z-50 w-full px-2 sm:px-4 pt-2 sm:pt-3">
      <div className="max-w-7xl mx-auto rounded-2xl bg-black/70 backdrop-blur-2xl border border-white/12 shadow-[0_14px_38px_-10px_rgba(0,0,0,0.85)] px-3 sm:px-5 h-16 flex items-center justify-between transition-all">
        
        {/* Brand Logo */}
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#06D6C7] via-zinc-800 to-black border border-[#06D6C7]/45 flex items-center justify-center shadow-[0_0_20px_-4px_rgba(6,214,199,0.45)] group-hover:scale-105 transition-transform">
              <Flame className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-lg font-extrabold tracking-tight text-white flex items-center gap-1.5 font-heading">
                FitPulse
              </span>
              <span className="block text-[10px] text-[#06D6C7] font-semibold -mt-1 tracking-widest uppercase">Smart Fitness</span>
            </div>
          </Link>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden lg:flex items-center gap-1 bg-white/[0.04] p-1 rounded-xl border border-white/10">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const active = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 ${
                  active
                    ? 'bg-white/[0.1] text-white border border-[#06D6C7]/60 shadow-[0_0_16px_-5px_rgba(6,214,199,0.55)]'
                    : 'text-zinc-300 hover:text-white hover:bg-white/[0.07] hover:-translate-y-0.5 border border-transparent'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-[#06D6C7]' : 'text-zinc-400'}`} />
                <span>{link.label}</span>
                {active && (
                  <span className="absolute -bottom-1 left-3 right-3 h-0.5 rounded-full bg-[#06D6C7]" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right CTA / Auth Status */}
        <div className="hidden lg:flex items-center gap-2.5">
          <Link
            href="/tracker"
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold uppercase tracking-wider bg-white text-black hover:bg-[#06D6C7] hover:text-black shadow-[0_8px_22px_-6px_rgba(6,214,199,0.4)] transition-all hover:-translate-y-0.5 active:scale-95"
          >
            <PlusCircle className="w-4 h-4" />
            Start Workout
          </Link>

          {activeAccountLabel ? (
            <div className="flex items-center gap-2">
              {sessionRole === 'admin' && (
                <Link
                  href="/admin"
                  className="px-2.5 py-1 rounded-full bg-[#FF6685]/20 border border-[#FF6685]/45 text-[#FF6685] text-[10px] font-extrabold uppercase tracking-wider"
                >
                  ADMIN
                </Link>
              )}
              <Link
                href={sessionRole === 'admin' ? '/admin' : '/profile'}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-white/[0.06] border border-white/15 hover:border-[#06D6C7]/60 transition-colors"
                title={sessionRole === 'admin' ? 'Admin Control Panel' : 'Profile Settings'}
              >
                <div className="w-6 h-6 rounded-full bg-[#06D6C7]/15 text-[#06D6C7] border border-[#06D6C7]/45 flex items-center justify-center text-xs font-bold">
                  {activeAccountLabel[0].toUpperCase()}
                </div>
                <span className="max-w-[110px] truncate">{activeAccountLabel}</span>
              </Link>
              <button
                onClick={handleSignOut}
                className="p-2 rounded-xl text-zinc-400 hover:text-[#FF6685] hover:bg-[#FF6685]/10 border border-transparent hover:border-[#FF6685]/30 transition-colors"
                title="Sign Out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              href="/auth/login"
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 hover:border-[#06D6C7]/60 transition-colors"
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
            className="px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1 bg-white text-black hover:bg-[#06D6C7] transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span className="hidden sm:inline">Workout</span>
          </Link>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl text-zinc-300 hover:text-white hover:bg-white/10 border border-white/15 focus:outline-none transition-colors"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden mt-2 max-w-7xl mx-auto rounded-2xl border border-white/15 bg-black/95 backdrop-blur-2xl px-4 pt-3 pb-5 space-y-2 shadow-2xl animate-fadeInUp">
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
                    ? 'bg-white/[0.1] text-white border border-[#06D6C7]/60'
                    : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-[#06D6C7]' : 'text-zinc-400'}`} />
                {link.label}
              </Link>
            );
          })}

          <div className="pt-3 border-t border-white/15 flex flex-col gap-2">
            <Link
              href="/tracker"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center gap-2 w-full py-3 rounded-xl text-sm font-extrabold bg-white text-black hover:bg-[#06D6C7] transition-colors"
            >
              <PlusCircle className="w-4 h-4" />
              Start Workout
            </Link>

            {activeAccountLabel ? (
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleSignOut();
                }}
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-sm font-semibold text-[#FF6685] bg-[#FF6685]/10 border border-[#FF6685]/30 transition-colors"
              >
                <LogOut className="w-4 h-4" />
                {sessionRole === 'admin' ? 'Admin Sign Out' : 'Sign Out'}
              </button>
            ) : (
              <Link
                href="/auth/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-center gap-2 w-full py-2.5 rounded-xl text-sm font-semibold text-white bg-white/[0.07] border border-white/15"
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
