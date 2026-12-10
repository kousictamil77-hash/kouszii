'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Lightfall from '@/components/Lightfall';
import {
  ShieldCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  KeyRound,
} from 'lucide-react';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Forgot password flow
  const [showForgot, setShowForgot] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMessage, setForgotMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = await res.json();
      if (!res.ok || !data?.success) {
        setError(data?.error || 'Administrator sign-in failed.');
        setLoading(false);
        return;
      }

      window.dispatchEvent(new Event('hw-user-changed'));
      router.push('/admin');
      router.refresh();
    } catch (err: any) {
      setError(err?.message || 'Network error while verifying administrator credentials.');
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotMessage(null);
    setForgotLoading(true);
    try {
      const res = await fetch('/api/admin/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotEmail.trim() }),
      });
      const data = await res.json();
      setForgotMessage(data?.message || data?.error || 'Request processed.');
    } catch {
      setForgotMessage('Unable to reach recovery service.');
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="relative min-h-[88vh] flex items-center justify-center px-4 py-12 overflow-hidden">
      {/* Lightfall WebGL Ambient Background */}
      <div className="absolute inset-0 pointer-events-none opacity-55 z-0">
        <Lightfall
          colors={['#FF6685', '#8B5CF6', '#06D6C7', '#3B82F6']}
          backgroundColor="#101629"
          speed={0.7}
          streakCount={5}
          streakWidth={1.1}
          streakLength={1}
          glow={1}
          density={0.75}
          twinkle={1}
          zoom={2.2}
          backgroundGlow={0.55}
          opacity={0.8}
          mouseInteraction={true}
          mouseStrength={0.7}
          mouseRadius={0.8}
        />
      </div>

      <div className="relative z-10 w-full max-w-md glass-panel rounded-3xl p-8 border border-[#34415E] shadow-[0_0_50px_rgba(139,92,246,0.18)] space-y-6">
        <div className="text-center space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FF6685]/15 border border-[#FF6685]/40 text-[#FF6685] text-[11px] font-extrabold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Restricted Admin Portal</span>
          </div>
          <h1 className="text-3xl font-extrabold text-[#F8FAFC] font-heading tracking-tight">
            Admin Sign In
          </h1>
          <p className="text-xs sm:text-sm text-[#AAB5CC]">
            Authorized FitPlanner administrators only. Standard user accounts are not permitted.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#FF6685]/15 border border-[#FF6685]/40 text-[#FF6685] text-xs font-medium"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {!showForgot ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#AAB5CC] ml-1">
                Administrator Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#AAB5CC]" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@fitplanner.app"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#151F35] border border-[#34415E] text-sm text-[#F8FAFC] placeholder-[#AAB5CC]/45 focus:outline-none focus:border-[#06D6C7] transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between px-1">
                <label className="block text-xs font-semibold text-[#AAB5CC]">Password</label>
                <button
                  type="button"
                  onClick={() => {
                    setShowForgot(true);
                    setForgotEmail(email);
                    setForgotMessage(null);
                  }}
                  className="text-[11px] font-semibold text-[#06D6C7] hover:text-[#8B5CF6] transition-colors"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#AAB5CC]" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter administrator password"
                  className="w-full pl-10 pr-11 py-3 rounded-xl bg-[#151F35] border border-[#34415E] text-sm text-[#F8FAFC] placeholder-[#AAB5CC]/45 focus:outline-none focus:border-[#06D6C7] transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#AAB5CC] hover:text-[#F8FAFC] p-1 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-neon-primary w-full py-3.5 rounded-xl font-extrabold text-sm flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Secure Admin Login</span>
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleForgotSubmit} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-[#151F35]/90 border border-[#34415E] text-xs text-[#AAB5CC] space-y-1">
              <div className="flex items-center gap-1.5 text-[#06D6C7] font-bold">
                <KeyRound className="w-3.5 h-3.5" />
                <span>Administrator Recovery</span>
              </div>
              <p>
                Enter your administrator email. If Supabase recovery is active, a reset link is
                dispatched; otherwise update <code className="text-[#F8FAFC]">ADMIN_PASSWORD</code>{' '}
                in your server environment variables.
              </p>
            </div>

            {forgotMessage && (
              <div className="flex items-start gap-2 p-3 rounded-xl bg-[#06D6C7]/15 border border-[#06D6C7]/40 text-[#06D6C7] text-xs">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{forgotMessage}</span>
              </div>
            )}

            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#AAB5CC]" />
              <input
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="admin@fitplanner.app"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-[#151F35] border border-[#34415E] text-sm text-[#F8FAFC] placeholder-[#AAB5CC]/45 focus:outline-none focus:border-[#06D6C7]"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowForgot(false)}
                className="px-4 py-3 rounded-xl bg-[#151F35] border border-[#34415E] text-xs font-bold text-[#AAB5CC] hover:text-[#F8FAFC]"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={forgotLoading}
                className="btn-neon-primary flex-1 py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2"
              >
                {forgotLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Send Recovery Guidance</span>
              </button>
            </div>
          </form>
        )}

        <div className="pt-4 border-t border-[#34415E]/70 flex items-center justify-between text-xs text-[#AAB5CC]">
          <Link
            href="/auth/login"
            className="inline-flex items-center gap-1.5 hover:text-[#06D6C7] transition-colors font-medium"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to User Login</span>
          </Link>
          <span className="text-[11px] text-[#AAB5CC]/70">No public admin signup</span>
        </div>
      </div>
    </div>
  );
}
