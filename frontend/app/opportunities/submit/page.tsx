'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { apiRequest } from '@/lib/api';
import { DashboardShell } from '@/components/layout/DashboardShell';
import {
  AlertBanner,
  Button,
  Card,
  Input,
  Select,
  Textarea,
} from '@/components/ui/primitives';

const schema = z.object({
  title: z.string().trim().min(4, 'Job title must be at least 4 characters'),
  companyName: z.string().trim().min(2, 'Company name is required'),
  companyWebsite: z.string().trim().url('Enter a valid URL').optional().or(z.literal('')),
  recruiterName: z.string().trim().optional(),
  recruiterEmail: z.string().trim().email('Enter a valid email').optional().or(z.literal('')),
  employmentType: z.enum([
    'FULL_TIME',
    'PART_TIME',
    'INTERNSHIP',
    'CAMPUS_PLACEMENT',
    'FREELANCE',
    'CONTRACT',
  ]),
  location: z.string().trim().min(2, 'Location is required'),
  isRemote: z.boolean().default(false),
  salaryOrStipend: z.string().trim().optional(),
  applicationUrl: z.string().trim().url('Enter a valid URL').optional().or(z.literal('')),
  advertisementSource: z.string().trim().min(2, 'Advertisement source is required'),
  requiredDocuments: z.string().trim().optional(),
  asksRegistrationFee: z.boolean().default(false),
  registrationFeeAmount: z.string().trim().optional(),
  contactDetails: z.string().trim().optional(),
  description: z.string().trim().min(30, 'Provide at least 30 characters describing the role'),
});

type FormValues = z.infer<typeof schema>;

export default function SubmitOpportunityPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      employmentType: 'INTERNSHIP',
      isRemote: false,
      asksRegistrationFee: false,
    },
  });

  const asksFee = watch('asksRegistrationFee');

  const onSubmit = async (values: FormValues) => {
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{ opportunity: { id: string } }>('/opportunities', {
        method: 'POST',
        body: JSON.stringify(values),
      });
      router.push(`/opportunities/${res.data.opportunity.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit opportunity');
    } finally {
      setSubmitting(false);
    }
  };

  if (!loading && !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Card className="p-8">
          <h1 className="text-xl font-bold text-navy">Sign in to submit an opportunity</h1>
          <p className="mt-2 text-sm text-slate-600">
            Authenticated submissions prevent spam and store risk assessments in your workspace.
          </p>
          <Link href="/login" className="mt-6 inline-block">
            <Button>Sign In</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <DashboardShell>
      <Card className="p-6">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lavender text-royal">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-navy">
              Submit Opportunity for Credibility &amp; Risk Check
            </h1>
            <p className="text-xs text-slate-500">
              New listings enter moderation review and receive an immediate rule-based risk analysis.
            </p>
          </div>
        </div>

        {error ? <AlertBanner tone="error" message={error} className="mt-4" /> : null}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Job / Internship Title *</label>
              <Input placeholder="e.g., Software Engineering Intern" {...register('title')} />
              {errors.title ? <p className="mt-1 text-xs text-status-reported">{errors.title.message}</p> : null}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Opportunity Type *</label>
              <Select {...register('employmentType')}>
                <option value="INTERNSHIP">Internship</option>
                <option value="FULL_TIME">Full-Time Job</option>
                <option value="CAMPUS_PLACEMENT">Campus Placement</option>
                <option value="FREELANCE">Freelance</option>
                <option value="PART_TIME">Part-Time</option>
                <option value="CONTRACT">Contract</option>
              </Select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Company Name *</label>
              <Input placeholder="Company name from ad" {...register('companyName')} />
              {errors.companyName ? <p className="mt-1 text-xs text-status-reported">{errors.companyName.message}</p> : null}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Company Website</label>
              <Input placeholder="https://company.com" {...register('companyWebsite')} />
              {errors.companyWebsite ? <p className="mt-1 text-xs text-status-reported">{errors.companyWebsite.message}</p> : null}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Recruiter Name</label>
              <Input placeholder="Name on email or message" {...register('recruiterName')} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Recruiter Email</label>
              <Input type="email" placeholder="hr@company.com" {...register('recruiterEmail')} />
              {errors.recruiterEmail ? <p className="mt-1 text-xs text-status-reported">{errors.recruiterEmail.message}</p> : null}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Location *</label>
              <Input placeholder="e.g., Bengaluru / Remote" {...register('location')} />
              {errors.location ? <p className="mt-1 text-xs text-status-reported">{errors.location.message}</p> : null}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Salary or Stipend</label>
              <Input placeholder="e.g., INR 35,000 / month" {...register('salaryOrStipend')} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Application URL</label>
              <Input placeholder="https://..." {...register('applicationUrl')} />
              {errors.applicationUrl ? <p className="mt-1 text-xs text-status-reported">{errors.applicationUrl.message}</p> : null}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Advertisement Source *</label>
              <Input placeholder="LinkedIn, WhatsApp, Campus Cell, Portal..." {...register('advertisementSource')} />
              {errors.advertisementSource ? <p className="mt-1 text-xs text-status-reported">{errors.advertisementSource.message}</p> : null}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Required Documents</label>
              <Input placeholder="Resume, Portfolio, Aadhaar, etc." {...register('requiredDocuments')} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Contact Details (Optional)</label>
              <Input placeholder="Phone / WhatsApp / Handle (stored confidentially)" {...register('contactDetails')} />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 rounded-xl border border-slate-200 bg-surface p-3.5 text-sm">
            <label className="flex items-center gap-2 font-medium text-navy">
              <input type="checkbox" className="h-4 w-4 rounded" {...register('isRemote')} />
              Remote Opportunity
            </label>
            <label className="flex items-center gap-2 font-medium text-status-reported">
              <input type="checkbox" className="h-4 w-4 rounded" {...register('asksRegistrationFee')} />
              Asks for registration, security, or training fee
            </label>
          </div>

          {asksFee ? (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Requested Fee Amount &amp; Reason</label>
              <Input placeholder="e.g., INR 1,999 refundable deposit" {...register('registrationFeeAmount')} />
            </div>
          ) : null}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">Job Description / Advertisement Text *</label>
            <Textarea
              rows={5}
              placeholder="Paste the full job description or message received..."
              {...register('description')}
            />
            {errors.description ? <p className="mt-1 text-xs text-status-reported">{errors.description.message}</p> : null}
          </div>

          <Button type="submit" disabled={submitting}>
            {submitting ? 'Analyzing & Saving...' : 'Run Risk Analysis & Submit for Review'}
          </Button>
        </form>
      </Card>
    </DashboardShell>
  );
}
