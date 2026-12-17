'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { KeyRound } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { AlertBanner, Button, Card, Input } from '@/components/ui/primitives';

export default function ForgotPasswordPage() {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<{ tone: 'success' | 'error'; msg: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    setLoading(true);
    try {
      await requestPasswordReset(email);
      setStatus({
        tone: 'success',
        msg: 'Password reset instructions have been sent via Firebase Authentication if an account exists.',
      });
    } catch (err) {
      setStatus({
        tone: 'error',
        msg: err instanceof Error ? err.message : 'Unable to send reset email',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-md flex-col justify-center px-4 py-12">
      <Card className="p-6 sm:p-8">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lavender text-royal">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-navy">Reset Password</h1>
            <p className="text-xs text-slate-500">Recover access to your TrustHire account</p>
          </div>
        </div>

        {status ? (
          <AlertBanner tone={status.tone} message={status.msg} className="mt-4" />
        ) : null}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Registered Email</label>
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Sending...' : 'Send Password Reset Link'}
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500">
          Remembered your password?{' '}
          <Link href="/login" className="font-semibold text-royal hover:underline">
            Back to sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
