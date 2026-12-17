'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Briefcase, ShieldCheck, PlusCircle } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { apiRequest } from '@/lib/api';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { AlertBanner, Button, Card, Input, Select, Textarea } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';

interface CompanyOption {
  id: string;
  name: string;
  verificationStatus: string;
}

interface RecruiterData {
  id: string;
  companyId?: string | null;
  fullName: string;
  professionalEmail: string;
  position: string;
  department?: string | null;
  linkedinUrl?: string | null;
  identityVerificationStatus: string;
  companyAssociationStatus: string;
  opportunities: Array<{
    id: string;
    title: string;
    moderationStatus: string;
    employmentType: string;
  }>;
}

export default function RecruiterHubPage() {
  const { user, loading } = useAuth();
  const [profile, setProfile] = useState<RecruiterData | null>(null);
  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [fullName, setFullName] = useState('');
  const [professionalEmail, setProfessionalEmail] = useState('');
  const [position, setPosition] = useState('');
  const [department, setDepartment] = useState('');
  const [companyId, setCompanyId] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [verifNotes, setVerifNotes] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; msg: string } | null>(null);

  const loadData = async () => {
    const [recRes, compRes] = await Promise.all([
      apiRequest<RecruiterData | null>('/recruiters/me').catch(() => null),
      apiRequest<CompanyOption[]>('/companies?limit=50').catch(() => null),
    ]);
    if (compRes?.data) setCompanies(compRes.data);
    if (recRes?.data) {
      setProfile(recRes.data);
      setFullName(recRes.data.fullName);
      setProfessionalEmail(recRes.data.professionalEmail);
      setPosition(recRes.data.position);
      setDepartment(recRes.data.department || '');
      setCompanyId(recRes.data.companyId || '');
      setLinkedinUrl(recRes.data.linkedinUrl || '');
    } else if (user) {
      setFullName(user.fullName);
      setProfessionalEmail(user.email);
    }
  };

  useEffect(() => {
    if (user && ['RECRUITER', 'ADMIN', 'SUPER_ADMIN'].includes(user.role)) {
      loadData();
    }
  }, [user]);

  if (!loading && (!user || !['RECRUITER', 'ADMIN', 'SUPER_ADMIN'].includes(user.role))) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Card className="p-8">
          <h1 className="text-xl font-bold text-navy">Recruiter Access Required</h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in with a Recruiter account to manage recruiter verification and submitted listings.
          </p>
          <Link href="/login" className="mt-5 inline-block">
            <Button>Sign In as Recruiter</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await apiRequest('/recruiters/profile', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          professionalEmail,
          position,
          department: department || undefined,
          companyId: companyId || null,
          linkedinUrl: linkedinUrl || undefined,
        }),
      });
      setFeedback({ tone: 'success', msg: 'Recruiter profile saved.' });
      await loadData();
    } catch (err) {
      setFeedback({ tone: 'error', msg: err instanceof Error ? err.message : 'Unable to save profile' });
    }
  };

  const requestVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const form = new FormData();
      if (companyId) form.append('companyId', companyId);
      form.append('notes', verifNotes);
      if (docFile) form.append('document', docFile);

      await apiRequest('/recruiters/verification', {
        method: 'POST',
        body: form,
      });
      setFeedback({ tone: 'success', msg: 'Recruiter verification submitted for admin moderation.' });
      setVerifNotes('');
      setDocFile(null);
      await loadData();
    } catch (err) {
      setFeedback({ tone: 'error', msg: err instanceof Error ? err.message : 'Verification request failed' });
    }
  };

  return (
    <DashboardShell>
      <div className="space-y-6">
        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lavender text-royal">
                <Briefcase className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-navy">Recruiter Verification Hub</h1>
                <p className="text-xs text-slate-500">
                  Identity verification and company association are reviewed independently.
                </p>
              </div>
            </div>
            <Link href="/opportunities/submit">
              <Button size="sm">
                <PlusCircle className="h-4 w-4" />
                Submit Opportunity
              </Button>
            </Link>
          </div>

          {profile ? (
            <div className="mt-4 flex flex-wrap gap-3 border-t border-slate-100 pt-4">
              <StatusBadge status={profile.identityVerificationStatus} prefix="Identity" />
              <StatusBadge status={profile.companyAssociationStatus} prefix="Company Link" />
            </div>
          ) : null}
        </Card>

        {feedback ? <AlertBanner tone={feedback.tone} message={feedback.msg} /> : null}

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-6">
            <h2 className="text-base font-bold text-navy">Recruiter Profile &amp; Affiliation</h2>
            <form onSubmit={saveProfile} className="mt-4 space-y-3">
              <Input placeholder="Full Name *" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              <Input type="email" placeholder="Professional Work Email *" value={professionalEmail} onChange={(e) => setProfessionalEmail(e.target.value)} required />
              <Input placeholder="Position / Title *" value={position} onChange={(e) => setPosition(e.target.value)} required />
              <Input placeholder="Department" value={department} onChange={(e) => setDepartment(e.target.value)} />
              <Select value={companyId} onChange={(e) => setCompanyId(e.target.value)}>
                <option value="">Select Affiliated Company...</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.verificationStatus})
                  </option>
                ))}
              </Select>
              <Input placeholder="LinkedIn Profile URL" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} />
              <Button type="submit" size="sm">Save Recruiter Profile</Button>
            </form>
          </Card>

          <Card className="p-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-navy">
              <ShieldCheck className="h-4 w-4 text-royal" />
              Request Identity &amp; Employment Verification
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Verified recruiters still have every job listing screened by moderators.
            </p>
            <form onSubmit={requestVerification} className="mt-4 space-y-3">
              <Textarea
                rows={4}
                placeholder="Describe your employment authorization, corporate HR email confirmation, or university placement credentials..."
                value={verifNotes}
                onChange={(e) => setVerifNotes(e.target.value)}
                required
              />
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">
                  Employment Proof / Authorization Letter (PNG/JPEG/PDF)
                </label>
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp,.pdf"
                  onChange={(e) => setDocFile(e.target.files?.[0] || null)}
                  className="text-xs text-slate-600"
                />
              </div>
              <Button type="submit" size="sm" disabled={!profile}>
                Submit Verification Request
              </Button>
            </form>
          </Card>
        </div>

        <Card className="p-6">
          <h2 className="text-base font-bold text-navy">Submitted Opportunities &amp; Moderation Status</h2>
          <div className="mt-3 space-y-2.5">
            {!profile || profile.opportunities.length === 0 ? (
              <p className="text-xs text-slate-500">No opportunities submitted yet.</p>
            ) : (
              profile.opportunities.map((o) => (
                <Link
                  key={o.id}
                  href={`/opportunities/${o.id}`}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-surface p-3 hover:border-royal/40"
                >
                  <span className="text-sm font-semibold text-navy">{o.title}</span>
                  <StatusBadge status={o.moderationStatus} />
                </Link>
              ))
            )}
          </div>
        </Card>
      </div>
    </DashboardShell>
  );
}
