'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  Bookmark,
  Building2,
  MapPin,
  Flag,
  RefreshCw,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { apiRequest } from '@/lib/api';
import { AlertBanner, Button, Card, Skeleton } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { CredibilityPanel } from '@/features/opportunities/CredibilityPanel';
import { formatDate, formatEnumLabel } from '@/lib/utils';
import type { CredibilityPanelData, RiskAssessmentData } from '@/types';

interface OpportunityDetail {
  id: string;
  title: string;
  companyId?: string | null;
  companyNameSnapshot: string;
  companyWebsiteSnapshot?: string | null;
  recruiterNameSnapshot?: string | null;
  recruiterEmailMasked?: string | null;
  description: string;
  employmentType: string;
  location: string;
  salaryOrStipend?: string | null;
  applicationUrl?: string | null;
  advertisementSource: string;
  requiredDocuments?: string | null;
  asksRegistrationFee: boolean;
  registrationFeeAmount?: string | null;
  moderationStatus: string;
  createdAt: string;
  isSaved: boolean;
  credibility: CredibilityPanelData;
  riskAssessments: RiskAssessmentData[];
  activeWarnings: Array<{
    id: string;
    title: string;
    summary: string;
    severity: string;
    publishedAt: string;
  }>;
  similarReportedListings: Array<{
    id: string;
    title: string;
    moderationStatus: string;
    _count: { fraudReports: number };
  }>;
}

export default function OpportunityDetailPage() {
  const params = useParams<{ id: string }>();
  const { user } = useAuth();
  const [opp, setOpp] = useState<OpportunityDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    apiRequest<OpportunityDetail>(`/opportunities/${params.id}`)
      .then((res) => setOpp(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Opportunity not found'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (params.id) load();
  }, [params.id]);

  const handleToggleSave = async () => {
    if (!opp) return;
    setSaving(true);
    try {
      const res = await apiRequest<{ saved: boolean }>(`/opportunities/${opp.id}/save`, {
        method: 'POST',
      });
      setOpp({ ...opp, isSaved: res.data.saved });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in to save opportunities');
    } finally {
      setSaving(false);
    }
  };

  const handleReanalyze = async () => {
    if (!opp) return;
    setAnalyzing(true);
    try {
      await apiRequest(`/opportunities/${opp.id}/analyze`, { method: 'POST' });
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in to run risk analysis');
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-8">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-56 w-full" />
      </div>
    );
  }

  if (!opp) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <AlertBanner tone="error" message={error || 'Opportunity not found'} />
      </div>
    );
  }

  const latestRisk = opp.riskAssessments[0];

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
      {error ? <AlertBanner tone="error" message={error} /> : null}

      {/* Active Warnings */}
      {opp.activeWarnings.map((w) => (
        <AlertBanner
          key={w.id}
          tone="error"
          title={`Moderator Community Warning: ${w.title}`}
          message={w.summary}
        />
      ))}

      {/* Header Card */}
      <Card className="p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-lavender px-2.5 py-0.5 text-xs font-semibold text-royal">
                {formatEnumLabel(opp.employmentType)}
              </span>
              <StatusBadge status={opp.moderationStatus} prefix="Listing" />
            </div>
            <h1 className="text-2xl font-bold text-navy">{opp.title}</h1>
            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
              <span className="flex items-center gap-1.5 font-medium text-navy">
                <Building2 className="h-4 w-4 text-royal" />
                {opp.companyId ? (
                  <Link href={`/companies/${opp.companyId}`} className="hover:underline">
                    {opp.companyNameSnapshot}
                  </Link>
                ) : (
                  opp.companyNameSnapshot
                )}
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="h-4 w-4 text-slate-400" />
                {opp.location}
              </span>
              {opp.salaryOrStipend ? <span>{opp.salaryOrStipend}</span> : null}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {user ? (
              <>
                <Button variant="outline" size="sm" onClick={handleToggleSave} disabled={saving}>
                  <Bookmark className={`h-4 w-4 ${opp.isSaved ? 'fill-royal text-royal' : ''}`} />
                  {opp.isSaved ? 'Saved' : 'Save'}
                </Button>
                <Button variant="secondary" size="sm" onClick={handleReanalyze} disabled={analyzing}>
                  <RefreshCw className={`h-4 w-4 ${analyzing ? 'animate-spin' : ''}`} />
                  Re-run Risk Scan
                </Button>
              </>
            ) : null}
            <Link href={`/reports/new?opportunityId=${opp.id}&company=${encodeURIComponent(opp.companyNameSnapshot)}`}>
              <Button variant="danger" size="sm">
                <Flag className="h-4 w-4" />
                Report Fraud
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* 5-Axis Credibility Panel */}
      <CredibilityPanel panel={opp.credibility} />

      {/* Explainable Automated Risk Analysis */}
      {latestRisk ? (
        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-navy">
                Explainable Rule-Based Risk Assessment
              </h2>
              <p className="text-xs text-slate-500">
                Assessed {formatDate(latestRisk.assessedAt)} &middot; Preliminary diagnostic only
              </p>
            </div>
            <StatusBadge
              status={latestRisk.riskCategory}
              prefix={`Score ${latestRisk.riskScore}/100`}
            />
          </div>

          <div className="mt-4 grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Detected Indicators &amp; Explanations
              </h3>
              <div className="mt-2.5 space-y-2">
                {latestRisk.indicators.length === 0 ? (
                  <div className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-status-verified" />
                    <span>No rule-based risk indicators triggered.</span>
                  </div>
                ) : (
                  latestRisk.indicators.map((ind, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-orange-200/70 bg-orange-50/40 p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 font-semibold text-navy">
                        <span className="flex items-center gap-1.5">
                          <AlertTriangle className="h-3.5 w-3.5 text-status-suspicious" />
                          {ind.label}
                        </span>
                        <span className="text-slate-500">+{ind.weight} pts</span>
                      </div>
                    </div>
                  ))
                )}
                <ul className="list-disc space-y-1 pl-4 pt-2 text-xs text-slate-600">
                  {latestRisk.explanations.map((exp, idx) => (
                    <li key={idx}>{exp}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Recommended Next Steps
              </h3>
              <ul className="mt-2.5 space-y-2">
                {latestRisk.suggestedNextSteps.map((step, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl border border-slate-100 bg-surface p-3 text-xs text-navy"
                  >
                    {step}
                  </li>
                ))}
              </ul>
              <p className="mt-3 rounded-xl border border-slate-200 bg-white p-3 text-[11px] leading-relaxed text-slate-500">
                {latestRisk.disclaimer}
              </p>
            </div>
          </div>
        </Card>
      ) : null}

      {/* Listing Details */}
      <Card className="p-6">
        <h2 className="text-base font-bold text-navy">Opportunity Details</h2>
        <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-700">
          {opp.description}
        </p>

        <div className="mt-6 grid gap-4 border-t border-slate-100 pt-4 text-xs sm:grid-cols-2">
          <div>
            <span className="font-semibold text-slate-500">Advertisement Source:</span>{' '}
            <span className="text-navy">{opp.advertisementSource}</span>
          </div>
          <div>
            <span className="font-semibold text-slate-500">Recruiter Contact (Masked):</span>{' '}
            <span className="text-navy">
              {opp.recruiterNameSnapshot || 'Not provided'}
              {opp.recruiterEmailMasked ? ` (${opp.recruiterEmailMasked})` : ''}
            </span>
          </div>
          <div>
            <span className="font-semibold text-slate-500">Required Documents:</span>{' '}
            <span className="text-navy">{opp.requiredDocuments || 'Standard resume'}</span>
          </div>
          <div>
            <span className="font-semibold text-slate-500">Fee Disclosure:</span>{' '}
            <span className={opp.asksRegistrationFee ? 'font-bold text-status-reported' : 'text-navy'}>
              {opp.asksRegistrationFee
                ? `Yes — ${opp.registrationFeeAmount || 'Upfront fee mentioned'}`
                : 'No upfront fee indicated'}
            </span>
          </div>
          {opp.applicationUrl ? (
            <div className="sm:col-span-2">
              <span className="font-semibold text-slate-500">Application URL (unverified external link):</span>{' '}
              <span className="inline-flex items-center gap-1 break-all font-mono text-royal">
                {opp.applicationUrl}
                <ExternalLink className="h-3 w-3 shrink-0" />
              </span>
            </div>
          ) : null}
        </div>
      </Card>

      {opp.similarReportedListings.length > 0 ? (
        <Card className="p-5">
          <h2 className="text-sm font-bold text-navy">Similar Reported Listings</h2>
          <div className="mt-3 space-y-2">
            {opp.similarReportedListings.map((sim) => (
              <Link
                key={sim.id}
                href={`/opportunities/${sim.id}`}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-surface p-3 text-xs hover:border-royal/30"
              >
                <span className="font-semibold text-navy">{sim.title}</span>
                <span className="text-status-reported font-semibold">
                  {sim._count.fraudReports} report(s)
                </span>
              </Link>
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
