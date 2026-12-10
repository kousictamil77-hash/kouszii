'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { LocalStore } from '@/lib/storage';
import { Mail, Lock, User, ArrowRight, Sparkles, AlertCircle, CheckCircle } from 'lucide-react';
import Link from 'next/link';

interface AuthFormProps {
  mode: 'login' | 'signup';
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!email || !password) {
      setErrorMsg('Please provide both email and password');
      setLoading(false);
      return;
    }

      if (isSupabaseConfigured()) {
      try {
        const supabase = createClient();
        if (supabase) {
          if (mode === 'signup') {
            const { error, data } = await supabase.auth.signUp({
              email,
              password,
              options: {
                data: {
                  full_name: fullName || email.split('@')[0],
                },
              },
            });

            if (error) {
              const isFetchErr = error.message.toLowerCase().includes('failed to fetch') || 
                                 error.message.toLowerCase().includes('fetch') ||
                                 error.message.toLowerCase().includes('networkerror');
              if (!isFetchErr) {
                setErrorMsg(error.message);
                setLoading(false);
                return;
              }
              console.warn('Supabase endpoint unreachable during sign up, falling back to server auth.');
            } else {
              const userEmail = (data.user?.email || email).toLowerCase().trim();
              const userName = data.user?.user_metadata?.full_name || fullName || email.split('@')[0];

              const apiRes = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: userEmail, password, fullName: userName }),
              });
              const apiData = await apiRes.json().catch(() => null);
              if (!apiRes.ok) {
                setErrorMsg(apiData?.error || 'Registration failed.');
                setLoading(false);
                return;
              }

              LocalStore.setCurrentUser(userEmail, userName, true);

              if (data.session) {
                router.push('/profile');
              } else {
                setSuccessMsg('Account created! Please check your email for confirmation or sign in.');
                setLoading(false);
              }
              return;
            }
          } else {
            // Login
            const { error, data } = await supabase.auth.signInWithPassword({
              email,
              password,
            });

            if (error) {
              const isFetchErr = error.message.toLowerCase().includes('failed to fetch') || 
                                 error.message.toLowerCase().includes('fetch') ||
                                 error.message.toLowerCase().includes('networkerror');
              if (!isFetchErr) {
                setErrorMsg(error.message === 'Invalid login credentials' 
                  ? 'Invalid email or password. Please try again or continue as Guest.' 
                  : error.message);
                setLoading(false);
                return;
              }
              console.warn('Supabase endpoint unreachable during sign in, falling back to server auth.');
            } else {
              const userEmail = (data.user?.email || email).toLowerCase().trim();
              const userName = data.user?.user_metadata?.full_name || email.split('@')[0];

              const apiRes = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: userEmail, password }),
              });
              const apiData = await apiRes.json().catch(() => null);
              if (!apiRes.ok) {
                setErrorMsg(apiData?.error || 'Sign-in rejected by server.');
                setLoading(false);
                return;
              }

              LocalStore.setCurrentUser(userEmail, userName, false);
              router.push('/profile');
              return;
            }
          }
        }
      } catch (err) {
        console.warn('Supabase auth exception, falling back to server auth:', err);
      }
    }

    // Server-backed session & password verification (role strictly forced to 'user')
    try {
      const cleanEmail = email.toLowerCase().trim();
      const endpoint = mode === 'signup' ? '/api/auth/register' : '/api/auth/login';
      const apiRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          password,
          fullName: fullName.trim() || undefined,
        }),
      });
      const apiData = await apiRes.json().catch(() => null);

      if (!apiRes.ok || !apiData?.success) {
        setErrorMsg(apiData?.error || 'Authentication failed. Please check your credentials.');
        setLoading(false);
        return;
      }

      const resolvedName = apiData.user?.full_name || fullName.trim() || cleanEmail.split('@')[0];
      LocalStore.setCurrentUser(cleanEmail, resolvedName, mode === 'signup');
      setLoading(false);
      router.push('/profile');
      router.refresh();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Unable to connect to authentication service.');
      setLoading(false);
    }
  };

  const handleGuestLogin = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      await fetch('/api/auth/guest', { method: 'POST' });
    } catch {
      // Allow local demo guest fallback if offline
    }
    LocalStore.setCurrentUser('demo.athlete@smartfitness.org', 'Alex Rivera', false);
    setLoading(false);
    router.push('/profile');
    router.refresh();
  };

  return (
    <div className="w-full max-w-md mx-auto rounded-3xl glass-panel border border-[#34415E] p-8 shadow-glass space-y-6 animate-fadeInUp">
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-[#06D6C7]/15 to-[#8B5CF6]/20 border border-[#06D6C7]/40 text-[#06D6C7] text-xs font-bold">
          <Sparkles className="w-3.5 h-3.5 text-[#8B5CF6]" />
          <span>FitPulse Smart Fitness</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-[#F8FAFC] font-heading">
          {mode === 'login' ? 'Welcome Back' : 'Join the Movement'}
        </h1>

        <p className="text-xs sm:text-sm text-[#AAB5CC]">
          {mode === 'login'
            ? 'Sign in to access your workout metrics, AI food scanner, and daily streaks'
            : 'Create your account to personalize your home workout and nutrition journey'}
        </p>
      </div>

      {/* Alerts */}
      {errorMsg && (
        <div className="p-3 rounded-xl bg-[#FF6685]/12 border border-[#FF6685]/45 text-[#FF6685] text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3 rounded-xl bg-[#A3E635]/12 border border-[#A3E635]/45 text-[#A3E635] text-xs flex items-center gap-2">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === 'signup' && (
          <div>
            <label className="block text-xs font-semibold text-[#AAB5CC] mb-1.5">Full Name</label>
            <div className="relative">
              <User className="w-4 h-4 text-[#AAB5CC] absolute left-3.5 top-3" />
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Alex Rivera"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-[#F8FAFC] text-xs focus:outline-none"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-[#AAB5CC] mb-1.5">Email Address</label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#AAB5CC] absolute left-3.5 top-3" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="athlete@domain.com"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-[#F8FAFC] text-xs focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#AAB5CC] mb-1.5">Password</label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#AAB5CC] absolute left-3.5 top-3" />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#151F35] border border-[#34415E] text-[#F8FAFC] text-xs focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="btn-neon-primary w-full py-3 rounded-xl font-extrabold text-xs flex items-center justify-center gap-2"
        >
          {loading
            ? 'Processing...'
            : mode === 'login'
            ? 'Sign In to FitPulse'
            : 'Create Free Account'}
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      {/* Guest Mode Direct Access */}
      <div className="pt-2">
        <button
          type="button"
          onClick={handleGuestLogin}
          className="w-full py-2.5 rounded-xl bg-[#151F35] hover:bg-[#202D49] text-[#AAB5CC] hover:text-[#F8FAFC] text-xs font-semibold border border-[#34415E] hover:border-[#06D6C7]/50 transition-all flex items-center justify-center gap-2"
        >
          <span>Continue as Guest / Demo Mode</span>
        </button>
      </div>

      {/* Toggle Link & Admin Portal */}
      <div className="text-center pt-2 space-y-2 text-xs text-[#AAB5CC]">
        {mode === 'login' ? (
          <p>
            Don&apos;t have an account?{' '}
            <Link href="/auth/signup" className="text-[#06D6C7] font-bold hover:text-[#8B5CF6] transition-colors">
              Sign up now
            </Link>
          </p>
        ) : (
          <p>
            Already have an account?{' '}
            <Link href="/auth/login" className="text-[#06D6C7] font-bold hover:text-[#8B5CF6] transition-colors">
              Log in
            </Link>
          </p>
        )}
        <div className="pt-2 border-t border-[#34415E]/60">
          <Link
            href="/admin/login"
            className="text-[11px] font-semibold text-[#AAB5CC] hover:text-[#FF6685] transition-colors"
          >
            Administrator? Open Admin Login →
          </Link>
        </div>
      </div>
    </div>
  );
}
