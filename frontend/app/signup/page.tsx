'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ShieldCheck, UserPlus } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { isFirebaseClientConfigured } from '@/lib/firebase';
import { AlertBanner, Button, Card, Input, Select } from '@/components/ui/primitives';

const signupSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  accountType: z.enum(['JOB_SEEKER', 'RECRUITER']),
  location: z.string().trim().optional(),
  universityOrOrg: z.string().trim().optional(),
});

type SignupValues = z.infer<typeof signupSchema>;

export default function SignupPage() {
  const router = useRouter();
  const { signupWithEmail, loginWithGoogle, loginLocalDevBoundary, authProviderMode } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { accountType: 'JOB_SEEKER' },
  });

  const selectedType = watch('accountType');

  const onSubmit = async (values: SignupValues) => {
    setError(null);
    setSubmitting(true);
    try {
      const user = isFirebaseClientConfigured
        ? await signupWithEmail(values)
        : await loginLocalDevBoundary({
            email: values.email,
            fullName: values.fullName,
            accountType: values.accountType,
          });
      router.push(user.role === 'RECRUITER' ? '/recruiter' : '/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete registration');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-lg flex-col justify-center px-4 py-12">
      <Card className="p-6 sm:p-8">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy text-white">
            <ShieldCheck className="h-5 w-5 text-paleblue" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-navy">Create your TrustHire account</h1>
            <p className="text-xs text-slate-500">
              Select Job Seeker or Recruiter onboarding
            </p>
          </div>
        </div>

        {error ? <AlertBanner tone="error" message={error} className="mt-4" /> : null}
        {!isFirebaseClientConfigured && authProviderMode === 'evaluation-boundary' ? (
          <AlertBanner
            tone="warning"
            title="Evaluation Auth Boundary Active"
            message="Firebase is not configured yet. New registrations create real PostgreSQL user records with strict RBAC roles via boundary tokens."
            className="mt-4"
          />
        ) : null}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Account Type</label>
            <Select {...register('accountType')}>
              <option value="JOB_SEEKER">Job Seeker / Student</option>
              <option value="RECRUITER">Recruiter / Hiring Representative</option>
            </Select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Full Name</label>
            <Input placeholder="e.g., Aarav Patel" {...register('fullName')} />
            {errors.fullName ? (
              <p className="mt-1 text-xs text-status-reported">{errors.fullName.message}</p>
            ) : null}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Email Address</label>
            <Input
              type="email"
              placeholder={selectedType === 'RECRUITER' ? 'name@company.com' : 'you@university.edu'}
              {...register('email')}
            />
            {errors.email ? (
              <p className="mt-1 text-xs text-status-reported">{errors.email.message}</p>
            ) : null}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Password</label>
            <Input type="password" placeholder="Minimum 8 characters" {...register('password')} />
            {errors.password ? (
              <p className="mt-1 text-xs text-status-reported">{errors.password.message}</p>
            ) : null}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">City / Location</label>
              <Input placeholder="Bengaluru, India" {...register('location')} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">
                {selectedType === 'RECRUITER' ? 'Company Name' : 'University / College'}
              </label>
              <Input
                placeholder={selectedType === 'RECRUITER' ? 'Acme Tech Pvt Ltd' : 'IIT / NIT / University'}
                {...register('universityOrOrg')}
              />
            </div>
          </div>

          <Button type="submit" className="w-full" disabled={submitting}>
            <UserPlus className="h-4 w-4" />
            {submitting ? 'Creating Account...' : 'Create Account'}
          </Button>
        </form>

        {isFirebaseClientConfigured ? (
          <Button
            variant="outline"
            className="mt-3 w-full"
            disabled={submitting}
            onClick={() =>
              loginWithGoogle(selectedType).then((u) =>
                router.push(u.role === 'RECRUITER' ? '/recruiter' : '/dashboard')
              )
            }
          >
            Continue with Google ({selectedType === 'RECRUITER' ? 'Recruiter' : 'Job Seeker'})
          </Button>
        ) : null}

        <p className="mt-6 text-center text-xs text-slate-500">
          Already registered?{' '}
          <Link href="/login" className="font-semibold text-royal hover:underline">
            Sign in
          </Link>
        </p>
      </Card>
    </div>
  );
}
