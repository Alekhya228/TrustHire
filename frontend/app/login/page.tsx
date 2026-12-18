'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ShieldCheck, Lock, Mail, ArrowRight } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { isFirebaseClientConfigured } from '@/lib/firebase';
import { AlertBanner, Button, Card, Input } from '@/components/ui/primitives';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginValues = z.infer<typeof loginSchema>;

const SEEDED_DEV_ACCOUNTS = [
  { label: 'Job Seeker (Aarav Patel)', email: 'aarav.patel@student.edu.in', role: 'JOB_SEEKER' },
  { label: 'Verified Recruiter (Priya Nair)', email: 'priya.nair@kestrelcloud.in', role: 'RECRUITER' },
  { label: 'Pending Recruiter (Vikram Mehta)', email: 'vikram.mehta@veridianlabs.io', role: 'RECRUITER' },
  { label: 'Moderator Admin (Rohan Deshmukh)', email: 'admin@trusthire.local', role: 'ADMIN' },
  { label: 'Super Admin (Ananya Sharma)', email: 'superadmin@trusthire.local', role: 'SUPER_ADMIN' },
];

export default function LoginPage() {
  const router = useRouter();
  const {
    loginWithEmail,
    loginWithGoogle,
    loginLocalDevBoundary,
    authProviderMode,
    authStatusError,
    refreshAuthStatus,
  } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  const redirectAfterLogin = (role: string) => {
    if (role === 'ADMIN' || role === 'SUPER_ADMIN') {
      router.push('/admin');
    } else if (role === 'RECRUITER') {
      router.push('/recruiter');
    } else {
      router.push('/dashboard');
    }
  };

  const onSubmit = async (values: LoginValues) => {
    setError(null);
    setSubmitting(true);
    try {
      const user = isFirebaseClientConfigured
        ? await loginWithEmail(values.email, values.password)
        : await loginLocalDevBoundary({ email: values.email });
      redirectAfterLogin(user.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const user = await loginWithGoogle('JOB_SEEKER');
      redirectAfterLogin(user.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDevLogin = async (email: string) => {
    setError(null);
    setSubmitting(true);
    try {
      const user = await loginLocalDevBoundary({ email });
      redirectAfterLogin(user.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Evaluation boundary login failed');
    } finally {
      setSubmitting(false);
    }
  };

  const isBoundary = !isFirebaseClientConfigured && authProviderMode === 'evaluation-boundary';
  const isUnconfigured = !isFirebaseClientConfigured && authProviderMode === 'unconfigured';
  const isUnreachable = !isFirebaseClientConfigured && authProviderMode === 'unreachable';

  return (
    <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-md flex-col justify-center px-4 py-12">
      <Card className="p-6 sm:p-8">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy text-white">
            <ShieldCheck className="h-5 w-5 text-paleblue" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-navy">Sign in to TrustHire</h1>
            <p className="text-xs text-slate-500">Access verification tools &amp; report tracking</p>
          </div>
        </div>

        {error ? <AlertBanner tone="error" message={error} className="mt-5" /> : null}

        {isUnreachable ? (
          <div className="mt-4 space-y-2">
            <AlertBanner
              tone="error"
              title="Connecting to TrustHire API..."
              message={
                authStatusError ||
                'API service is waking up or BACKEND_API_URL is not pointing to your Render API.'
              }
            />
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => refreshAuthStatus()}
            >
              Retry API Connection
            </Button>
          </div>
        ) : null}

        {isBoundary ? (
          <AlertBanner
            tone="warning"
            title="Evaluation Auth Boundary Active"
            message="Firebase credentials are not configured on this deployment. Accounts and PostgreSQL roles work via signed boundary tokens (password check skipped until Firebase keys are added)."
            className="mt-4"
          />
        ) : null}

        {isUnconfigured ? (
          <AlertBanner
            tone="warning"
            title="Firebase Authentication Not Configured"
            message="Add FIREBASE_* and NEXT_PUBLIC_FIREBASE_* environment variables (or set ENABLE_EVALUATION_AUTH_BOUNDARY=true on the API for evaluation mode)."
            className="mt-4"
          />
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Email Address</label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <Input
                type="email"
                placeholder="you@example.com"
                className="pl-10"
                {...register('email')}
              />
            </div>
            {errors.email ? (
              <p className="mt-1 text-xs text-status-reported">{errors.email.message}</p>
            ) : null}
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-navy">Password</label>
              <Link href="/forgot-password" className="text-xs font-medium text-royal hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <Input
                type="password"
                placeholder="••••••••"
                className="pl-10"
                {...register('password')}
              />
            </div>
            {errors.password ? (
              <p className="mt-1 text-xs text-status-reported">{errors.password.message}</p>
            ) : null}
          </div>

          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign In'}
            <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        {isFirebaseClientConfigured ? (
          <div className="mt-4">
            <Button
              variant="outline"
              className="w-full"
              onClick={handleGoogle}
              disabled={submitting}
            >
              Continue with Google
            </Button>
          </div>
        ) : null}

        {isBoundary ? (
          <div className="mt-6 border-t border-slate-200 pt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              QA Role Accounts (Evaluation Boundary)
            </p>
            <div className="mt-2.5 grid gap-2">
              {SEEDED_DEV_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleQuickDevLogin(acc.email)}
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-left text-xs font-medium text-navy hover:bg-lavender/60"
                >
                  <span>{acc.label}</span>
                  <span className="rounded bg-surface px-2 py-0.5 text-[10px] font-semibold text-royal">
                    {acc.role}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        <p className="mt-6 text-center text-xs text-slate-500">
          Don&apos;t have an account?{' '}
          <Link href="/signup" className="font-semibold text-royal hover:underline">
            Create an account
          </Link>
        </p>
      </Card>
    </div>
  );
}
