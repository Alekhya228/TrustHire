'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Flag, Lock, Upload } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { apiRequest } from '@/lib/api';
import { DashboardShell } from '@/components/layout/DashboardShell';
import {
  AlertBanner,
  Button,
  Card,
  Input,
  Select,
  Skeleton,
  Textarea,
} from '@/components/ui/primitives';

const schema = z.object({
  category: z.enum([
    'FAKE_INTERNSHIP',
    'FAKE_JOB_ADVERTISEMENT',
    'REGISTRATION_FEE_SCAM',
    'TRAINING_FEE_SCAM',
    'IMPERSONATED_COMPANY',
    'FAKE_HR_RECRUITER',
    'SUSPICIOUS_INTERVIEW_INVITATION',
    'SENSITIVE_INFO_REQUEST',
    'FAKE_OFFER_LETTER',
    'MISLEADING_SALARY',
    'OTHER_RECRUITMENT_FRAUD',
  ]),
  companyNameReported: z.string().trim().min(2, 'Company name is required'),
  recruiterDetailsReported: z.string().trim().optional(),
  advertisementUrl: z.string().trim().optional(),
  incidentDate: z.string().min(1, 'Incident date is required'),
  description: z.string().trim().min(25, 'Describe the incident in at least 25 characters'),
});

type FormValues = z.infer<typeof schema>;

function NewReportContent() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const prefillCompany = searchParams.get('company') || '';
  const prefillOppId = searchParams.get('opportunityId') || '';

  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [evidenceType, setEvidenceType] = useState('SCREENSHOT');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      category: 'REGISTRATION_FEE_SCAM',
      companyNameReported: prefillCompany,
      incidentDate: new Date().toISOString().slice(0, 10),
    },
  });

  const onSubmit = async (values: FormValues) => {
    setError(null);
    setSubmitting(true);
    try {
      const created = await apiRequest<{ report: { id: string } }>('/reports', {
        method: 'POST',
        body: JSON.stringify({
          ...values,
          opportunityId: prefillOppId || undefined,
        }),
      });

      const reportId = created.data.report.id;

      if (evidenceFile) {
        const form = new FormData();
        form.append('file', evidenceFile);
        form.append('evidenceType', evidenceType);
        await apiRequest(`/reports/${reportId}/evidence`, {
          method: 'POST',
          body: form,
        });
      }

      router.push(`/reports/${reportId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit fraud report');
    } finally {
      setSubmitting(false);
    }
  };

  if (!loading && !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Card className="p-8">
          <h1 className="text-xl font-bold text-navy">Sign in to report fraud confidentially</h1>
          <p className="mt-2 text-sm text-slate-600">
            Accounts protect evidence ownership and prevent automated false-accusation spam.
          </p>
          <Link href="/login" className="mt-5 inline-block">
            <Button>Sign In</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <DashboardShell>
      <Card className="p-6">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-status-reported">
            <Flag className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-navy">Report Recruitment Fraud</h1>
            <p className="text-xs text-slate-500">
              Your identity and uploaded evidence are kept strictly confidential and never exposed publicly.
            </p>
          </div>
        </div>

        <AlertBanner
          tone="info"
          title="Private Evidence Protection"
          message="Screenshots, emails, and offer letters are stored privately behind role-based access control. Only you and authorized TrustHire moderators can inspect them."
          className="mt-4"
        />

        {error ? <AlertBanner tone="error" message={error} className="mt-4" /> : null}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Fraud Category *</label>
              <Select {...register('category')}>
                <option value="REGISTRATION_FEE_SCAM">Registration Fee Scam</option>
                <option value="TRAINING_FEE_SCAM">Training Fee Scam Disguised as Hiring</option>
                <option value="FAKE_INTERNSHIP">Fake Internship</option>
                <option value="FAKE_JOB_ADVERTISEMENT">Fake Job Advertisement</option>
                <option value="IMPERSONATED_COMPANY">Impersonated Company</option>
                <option value="FAKE_HR_RECRUITER">Fake HR Recruiter</option>
                <option value="SUSPICIOUS_INTERVIEW_INVITATION">Suspicious Interview Invitation</option>
                <option value="SENSITIVE_INFO_REQUEST">Requests for Sensitive Personal Info / OTP</option>
                <option value="FAKE_OFFER_LETTER">Fake Offer Letter</option>
                <option value="MISLEADING_SALARY">Misleading Salary Advertisement</option>
                <option value="OTHER_RECRUITMENT_FRAUD">Other Recruitment Fraud</option>
              </Select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">Date of Incident *</label>
              <Input type="date" {...register('incidentDate')} />
              {errors.incidentDate ? (
                <p className="mt-1 text-xs text-status-reported">{errors.incidentDate.message}</p>
              ) : null}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">
                Company / Entity Name *
              </label>
              <Input placeholder="Reported company or agency name" {...register('companyNameReported')} />
              {errors.companyNameReported ? (
                <p className="mt-1 text-xs text-status-reported">
                  {errors.companyNameReported.message}
                </p>
              ) : null}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-navy">
                Recruiter Details (Email / Phone / Handle)
              </label>
              <Input
                placeholder="e.g., hr.desk@gmail.com / WhatsApp number"
                {...register('recruiterDetailsReported')}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">
              Advertisement URL (if available)
            </label>
            <Input placeholder="https://..." {...register('advertisementUrl')} />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-navy">
              Incident Description *
            </label>
            <Textarea
              rows={5}
              placeholder="Explain what happened, what fees or sensitive details were requested, and how they contacted you..."
              {...register('description')}
            />
            {errors.description ? (
              <p className="mt-1 text-xs text-status-reported">{errors.description.message}</p>
            ) : null}
          </div>

          <div className="rounded-xl border border-dashed border-slate-300 bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-navy">
                <Lock className="h-3.5 w-3.5 text-royal" />
                Attach Confidential Evidence (Optional, PNG/JPEG/WEBP/PDF max 5MB)
              </span>
              <Select
                value={evidenceType}
                onChange={(e) => setEvidenceType(e.target.value)}
                className="w-auto py-1.5 text-xs"
              >
                <option value="SCREENSHOT">Screenshot</option>
                <option value="EMAIL_EVIDENCE">Email Correspondence</option>
                <option value="OFFER_LETTER">Fake Offer Letter</option>
                <option value="PAYMENT_RECEIPT">Payment / UPI Request</option>
                <option value="OTHER">Other Attachment</option>
              </Select>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <Upload className="h-4 w-4 text-slate-400" />
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.pdf"
                onChange={(e) => setEvidenceFile(e.target.files?.[0] || null)}
                className="text-xs text-slate-600"
              />
            </div>
          </div>

          <Button type="submit" variant="danger" disabled={submitting}>
            {submitting ? 'Submitting Confidential Report...' : 'Submit Fraud Report'}
          </Button>
        </form>
      </Card>
    </DashboardShell>
  );
}

export default function NewReportPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-4xl p-8"><Skeleton className="h-72 w-full" /></div>}>
      <NewReportContent />
    </Suspense>
  );
}
