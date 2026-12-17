'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Building2, Globe, MapPin, UserCheck, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { apiRequest } from '@/lib/api';
import { AlertBanner, Button, Card, Input, Skeleton, Textarea } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDate } from '@/lib/utils';

interface CompanyDetail {
  id: string;
  name: string;
  officialWebsite?: string | null;
  businessEmailDomain?: string | null;
  industry: string;
  location: string;
  headquarters?: string | null;
  companySize?: string | null;
  description: string;
  registrationNumber?: string | null;
  verificationStatus: string;
  lastVerifiedAt?: string | null;
  recruiters: Array<{
    id: string;
    fullName: string;
    position: string;
    identityVerificationStatus: string;
    companyAssociationStatus: string;
  }>;
  opportunities: Array<{
    id: string;
    title: string;
    employmentType: string;
    location: string;
    moderationStatus: string;
    riskAssessments: Array<{ riskCategory: string; riskScore: number }>;
  }>;
  communityWarnings: Array<{
    id: string;
    title: string;
    summary: string;
    severity: string;
    publishedAt: string;
  }>;
  verifications: Array<{
    id: string;
    status: string;
    domainProofNotes?: string | null;
    reviewerNotes?: string | null;
    reviewedAt?: string | null;
    createdAt: string;
  }>;
}

export default function CompanyDetailPage() {
  const params = useParams<{ id: string }>();
  const { user } = useAuth();
  const [company, setCompany] = useState<CompanyDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [officialEmail, setOfficialEmail] = useState('');
  const [domainProofNotes, setDomainProofNotes] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; msg: string } | null>(null);

  const load = () => {
    apiRequest<CompanyDetail>(`/companies/${params.id}`)
      .then((res) => setCompany(res.data))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (params.id) load();
  }, [params.id]);

  const submitVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    setFeedback(null);
    try {
      const form = new FormData();
      form.append('officialEmailUsed', officialEmail);
      form.append('domainProofNotes', domainProofNotes);
      if (docFile) form.append('document', docFile);

      await apiRequest(`/companies/${company.id}/verification`, {
        method: 'POST',
        body: form,
      });
      setFeedback({ tone: 'success', msg: 'Company verification request submitted for admin review.' });
      setDomainProofNotes('');
      setDocFile(null);
      load();
    } catch (err) {
      setFeedback({ tone: 'error', msg: err instanceof Error ? err.message : 'Submission failed' });
    }
  };

  if (loading) {
    return <div className="mx-auto max-w-5xl p-8"><Skeleton className="h-64 w-full" /></div>;
  }

  if (!company) {
    return <div className="mx-auto max-w-4xl p-8"><AlertBanner tone="error" message="Company not found." /></div>;
  }

  const canSubmitVerif = user && ['RECRUITER', 'ADMIN', 'SUPER_ADMIN'].includes(user.role);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      {company.communityWarnings.map((w) => (
        <AlertBanner
          key={w.id}
          tone="error"
          title={`Public Warning: ${w.title}`}
          message={w.summary}
        />
      ))}

      <Card className="p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-paleblue text-royal">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-navy">{company.name}</h1>
              <p className="text-sm text-slate-500">
                {company.industry} &middot; {company.location}
              </p>
              <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-600">
                {company.officialWebsite ? (
                  <span className="flex items-center gap-1">
                    <Globe className="h-3.5 w-3.5 text-royal" />
                    {company.officialWebsite}
                  </span>
                ) : null}
                {company.businessEmailDomain ? (
                  <span className="font-mono font-semibold text-navy">
                    Domain: @{company.businessEmailDomain}
                  </span>
                ) : null}
                {company.registrationNumber ? (
                  <span>Reg: {company.registrationNumber}</span>
                ) : null}
              </div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <StatusBadge status={company.verificationStatus} />
            <span className="text-[11px] text-slate-400">
              Verified: {formatDate(company.lastVerifiedAt)}
            </span>
          </div>
        </div>
        <p className="mt-4 text-sm leading-relaxed text-slate-700">{company.description}</p>
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-navy">
            <UserCheck className="h-4 w-4 text-royal" />
            Verified Associated Recruiters
          </h2>
          <div className="mt-3 space-y-2.5">
            {company.recruiters.length === 0 ? (
              <p className="text-xs text-slate-500">No verified recruiters linked yet.</p>
            ) : (
              company.recruiters.map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-xl bg-surface p-3 text-xs">
                  <div>
                    <p className="font-semibold text-navy">{r.fullName}</p>
                    <p className="text-slate-500">{r.position}</p>
                  </div>
                  <StatusBadge status={r.identityVerificationStatus} />
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-navy">
            <ShieldCheck className="h-4 w-4 text-royal" />
            Verification History
          </h2>
          <div className="mt-3 space-y-2.5">
            {company.verifications.length === 0 ? (
              <p className="text-xs text-slate-500">No verification submissions recorded.</p>
            ) : (
              company.verifications.map((v) => (
                <div key={v.id} className="rounded-xl border border-slate-100 bg-surface p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <StatusBadge status={v.status} />
                    <span className="text-slate-400">{formatDate(v.reviewedAt || v.createdAt)}</span>
                  </div>
                  {v.reviewerNotes ? (
                    <p className="mt-1.5 text-slate-600">{v.reviewerNotes}</p>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="text-base font-bold text-navy">Submitted Opportunities</h2>
        <div className="mt-3 space-y-2.5">
          {company.opportunities.length === 0 ? (
            <p className="text-xs text-slate-500">No opportunities listed for this organization.</p>
          ) : (
            company.opportunities.map((o) => (
              <Link
                key={o.id}
                href={`/opportunities/${o.id}`}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-surface p-3 hover:border-royal/40"
              >
                <div>
                  <p className="text-sm font-semibold text-navy">{o.title}</p>
                  <p className="text-xs text-slate-500">{o.location}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={o.moderationStatus} />
                  {o.riskAssessments[0] ? (
                    <StatusBadge status={o.riskAssessments[0].riskCategory} />
                  ) : null}
                </div>
              </Link>
            ))
          )}
        </div>
      </Card>

      {canSubmitVerif ? (
        <Card className="p-6">
          <h2 className="text-base font-bold text-navy">Submit Company Verification Request</h2>
          {feedback ? <AlertBanner tone={feedback.tone} message={feedback.msg} className="mt-3" /> : null}
          <form onSubmit={submitVerification} className="mt-4 space-y-3">
            <Input
              type="email"
              placeholder="Corporate work email (e.g., hr@company.com)"
              value={officialEmail}
              onChange={(e) => setOfficialEmail(e.target.value)}
              required
            />
            <Textarea
              rows={3}
              placeholder="Provide MCA/CIN registration notes, DNS ownership proof, or authorization details..."
              value={domainProofNotes}
              onChange={(e) => setDomainProofNotes(e.target.value)}
              required
            />
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Supporting Incorporation / Authorization Document (PNG/JPEG/PDF, max 5MB)
              </label>
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.pdf"
                onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                className="text-xs text-slate-600"
              />
            </div>
            <Button type="submit" size="sm">Submit Verification Documents</Button>
          </form>
        </Card>
      ) : null}
    </div>
  );
}
