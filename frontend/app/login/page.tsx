'use client';

import React, { useState, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import BrandLogo from '@/components/BrandLogo';
import {
  AlertCircle,
  ArrowRight,
  Clock,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';

function LoginContent() {
  const { login } = useAuth();
  const searchParams = useSearchParams();
  const registeredPending = searchParams.get('registered') === 'pending';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isPendingApprovalError =
    error !== null &&
    (error.toLowerCase().includes('not approved') || error.toLowerCase().includes('disabled'));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim()) {
      setError('Email is required.');
      return;
    }

    if (password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    setLoading(true);
    try {
      await login({ email: email.trim(), password });
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Invalid email or password. Please verify your credentials.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[86vh] flex items-center justify-center px-4 py-12 bg-gradient-to-b from-[#FAF8FF] via-white to-white relative">
      <div className="pointer-events-none absolute top-16 left-1/4 w-96 h-96 bg-violet-300/15 rounded-full blur-[120px]" />

      <div className="w-full max-w-md space-y-6 relative z-10">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <BrandLogo variant="badge" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight uppercase">
            Sign in to WRITE <span className="text-[#7C3AED]">SOMETHING</span>
          </h1>
          <p className="text-xs font-semibold text-[#7C3AED] tracking-wide uppercase">
            &quot;Beautiful Writing, Confident Minds&quot;
          </p>
        </div>

        <div className="rounded-[2rem] bg-white border border-slate-200/90 shadow-xl shadow-violet-950/5 p-7 sm:p-8 space-y-5">
          {registeredPending && !error && (
            <div className="p-3.5 rounded-2xl bg-violet-50 border border-violet-200 flex items-start gap-3 text-violet-900 text-xs">
              <Clock className="h-4 w-4 shrink-0 mt-0.5 text-[#7C3AED]" />
              <span>
                Your registration was submitted. You can sign in here as soon as an administrator
                approves your account.
              </span>
            </div>
          )}

          {error && (
            <div
              className={`p-3.5 rounded-2xl border flex items-start gap-3 text-xs ${
                isPendingApprovalError
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {isPendingApprovalError ? (
                <Clock className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              )}
              <div className="space-y-1">
                <p className="font-semibold">{error}</p>
                {isPendingApprovalError && (
                  <p className="text-[11px] text-amber-800">
                    New registrations require Administrator approval before the first login.
                  </p>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@institution.com"
                  className="w-full pl-10 pr-4 py-2.5 text-xs rounded-xl glass-input focus:outline-none text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 text-xs rounded-xl glass-input focus:outline-none text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-gradient-to-r from-[#7C3AED] to-[#6D28D9] hover:from-[#6D28D9] hover:to-[#5B21B6] text-white font-bold text-xs sm:text-sm transition-all shadow-lg shadow-violet-600/25 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer mt-2"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Workspace</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <div className="p-3 rounded-2xl bg-[#FAF8FF] border border-violet-100 text-[11px] text-slate-600 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#7C3AED] shrink-0" />
            <span>Single active JWT session security is enforced per account.</span>
          </div>

          <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
            Don&apos;t have an account yet?{' '}
            <Link href="/register" className="font-bold text-[#7C3AED] hover:underline">
              Create an account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[80vh] flex items-center justify-center bg-white">
          <Loader2 className="h-7 w-7 animate-spin text-[#7C3AED]" />
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
