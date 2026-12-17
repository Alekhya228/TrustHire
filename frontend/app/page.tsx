'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Search,
  ShieldCheck,
  Building2,
  UserCheck,
  Cpu,
  Flag,
  Lock,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  ChevronDown,
  FileSearch,
  Scale,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { Button, Card, Input, Skeleton } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDate } from '@/lib/utils';

interface PublicStats {
  verifiedCompanies: number;
  verifiedRecruiters: number;
  opportunitiesChecked: number;
  activeWarnings: number;
  confirmedScamsPrevented: number;
  totalReports: number;
}

interface VerifiedCompanySummary {
  id: string;
  name: string;
  slug: string;
  industry: string;
  location: string;
  verificationStatus: string;
  _count: { opportunities: number; recruiters: number };
}

interface PublicWarning {
  id: string;
  title: string;
  summary: string;
  severity: string;
  warningType: string;
  publishedAt: string;
}

const FAQS = [
  {
    q: 'Does a Verified Company badge mean every job mentioning that company is safe?',
    a: 'No. Scammers frequently impersonate well-known companies. TrustHire displays five separate signals—Company Identity, Recruiter Affiliation, Listing Review, Automated Risk, and Community Reports—so you can confirm whether the specific recruiter and listing are genuinely connected.',
  },
  {
    q: 'How does TrustHire’s automated risk score work?',
    a: 'TrustHire uses a transparent, rule-based engine that checks for registration/training fee demands, OTP or banking solicitation, free webmail addresses pretending to be corporate HR, shortened application URLs, and suspicious guarantees. It provides preliminary explanations, never an automatic accusation of fraud.',
  },
  {
    q: 'Are screenshots and offer letters I upload as fraud evidence made public?',
    a: 'Never. Evidence files are stored privately with restricted access so only the submitting reporter and authorized TrustHire moderators can inspect them. Public community warnings only publish redacted, moderator-verified summaries.',
  },
  {
    q: 'How can a genuine company or campus recruiter get verified?',
    a: 'Register a Recruiter account, link your corporate profile, and submit official domain and employment documentation. Moderators review and record verification decisions in an immutable audit log.',
  },
];

export default function LandingPage() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [stats, setStats] = useState<PublicStats | null>(null);
  const [companies, setCompanies] = useState<VerifiedCompanySummary[]>([]);
  const [warnings, setWarnings] = useState<PublicWarning[]>([]);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    Promise.all([
      apiRequest<PublicStats>('/stats/public').catch(() => null),
      apiRequest<VerifiedCompanySummary[]>('/companies?status=VERIFIED&limit=4').catch(() => null),
      apiRequest<{ warnings: PublicWarning[] }>('/warnings').catch(() => null),
    ])
      .then(([statsRes, compRes, warnRes]) => {
        if (statsRes?.data) setStats(statsRes.data);
        if (compRes?.data) setCompanies(compRes.data);
        if (warnRes?.data?.warnings) setWarnings(warnRes.data.warnings.slice(0, 3));
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    router.push(trimmed ? `/opportunities?q=${encodeURIComponent(trimmed)}` : '/opportunities');
  };

  return (
    <div className="flex flex-col">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-paleblue/70 via-white to-surface trust-grid-bg">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="mx-auto max-w-3xl text-center"
          >
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-royal/20 bg-lavender px-3.5 py-1.5 text-xs font-semibold text-royal">
              <ShieldCheck className="h-4 w-4" />
              <span>Apply with Confidence. Verify Before You Trust.</span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-navy sm:text-5xl lg:text-[54px] lg:leading-[1.12]">
              Your Next Opportunity Should Be Genuine.
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              TrustHire is a recruitment credibility platform that verifies companies, recruiter
              identities, and job or internship listings before you share personal documents, pay a
              fee, or accept an offer.
            </p>

            {/* PROMINENT SEARCH BAR */}
            <form
              onSubmit={handleSearch}
              className="mx-auto mt-8 flex max-w-2xl flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-2 shadow-card sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search company, recruiter, job URL, title, or email domain..."
                  className="border-0 pl-10 shadow-none focus:ring-0"
                  aria-label="Verify opportunity search"
                />
              </div>
              <Button type="submit" size="lg" className="shrink-0">
                Verify an Opportunity
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link href="/opportunities/submit">
                <Button variant="secondary" size="md">
                  Check a New Job Ad
                </Button>
              </Link>
              <Link href="/companies">
                <Button variant="outline" size="md">
                  Explore Verified Companies
                </Button>
              </Link>
              <Link href="/reports/new">
                <Button variant="ghost" size="md" className="text-status-reported hover:bg-rose-50">
                  <Flag className="h-4 w-4" />
                  Report a Scam
                </Button>
              </Link>
            </div>
          </motion.div>

          {/* LIVE DATABASE METRICS */}
          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {loading || !stats ? (
              Array.from({ length: 4 }).map((_, i) => (
                <Card key={i} className="p-5">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="mt-3 h-8 w-16" />
                </Card>
              ))
            ) : (
              [
                {
                  label: 'Verified Companies',
                  value: stats.verifiedCompanies,
                  sub: 'Passed domain & registration checks',
                },
                {
                  label: 'Opportunities Checked',
                  value: stats.opportunitiesChecked,
                  sub: 'Evaluated for risk & moderation',
                },
                {
                  label: 'Active Public Warnings',
                  value: stats.activeWarnings,
                  sub: 'Evidence-backed community alerts',
                },
                {
                  label: 'Confirmed Violations',
                  value: stats.confirmedScamsPrevented,
                  sub: `${stats.totalReports} total reports logged`,
                },
              ].map((m) => (
                <Card key={m.label} className="p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {m.label}
                  </p>
                  <p className="mt-2 text-3xl font-bold text-navy">{m.value}</p>
                  <p className="mt-1 text-xs text-slate-500">{m.sub}</p>
                </Card>
              ))
            )}
          </div>
        </div>
      </section>

      {/* HOW TRUSTHIRE WORKS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-royal">
            How TrustHire Works
          </p>
          <h2 className="mt-2 text-2xl font-bold text-navy sm:text-3xl">
            Verification-First Architecture Before You Apply
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            Every opportunity is evaluated across independent trust axes rather than a single
            misleading checkmark.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              step: '01',
              icon: FileSearch,
              title: 'Submit or Search an Opportunity',
              desc: 'Paste a job title, company, recruiter email, or advertisement URL to inspect existing verification records or run a fresh risk scan.',
            },
            {
              step: '02',
              icon: Cpu,
              title: 'Inspect 5 Independent Trust Signals',
              desc: 'Review Company Identity, Recruiter Affiliation, Listing Review, Rule-Based Risk Analysis, and Community Reports side by side.',
            },
            {
              step: '03',
              icon: Lock,
              title: 'Report Fraud with Private Evidence',
              desc: 'If an offer asks for registration fees, security deposits, or OTPs, submit screenshots and offer letters privately for moderator action.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.step} className="p-6 transition-shadow hover:shadow-soft">
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lavender text-royal">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-bold text-slate-400">STEP {item.step}</span>
                </div>
                <h3 className="mt-5 text-lg font-semibold text-navy">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </Card>
            );
          })}
        </div>
      </section>

      {/* FEATURES & VERIFICATION PROCESS */}
      <section className="border-y border-slate-200/80 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-royal">
                Transparent Credibility Model
              </p>
              <h2 className="mt-2 text-2xl font-bold text-navy sm:text-3xl">
                Never Mistake One Signal for Total Legitimacy
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                A verified recruiter identity does not automatically guarantee every listing is valid,
                and an automated keyword check is never proof of fraud on its own. TrustHire keeps
                every indicator transparent.
              </p>

              <div className="mt-6 space-y-3">
                {[
                  'Corporate domain and registration proof verification for companies',
                  'Separate identity + employer affiliation verification for recruiters',
                  'Explainable rule-based scanning for advance fees, webmail domains & URL shorteners',
                  'Restricted evidence storage protecting reporter identities and personal data',
                ].map((line) => (
                  <div key={line} className="flex items-start gap-2.5 text-sm text-navy">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-status-verified" />
                    <span>{line}</span>
                  </div>
                ))}
              </div>
            </div>

            <Card className="bg-surface p-6">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <span className="text-sm font-bold text-navy">
                  Sample Multi-Axis Credibility Breakdown
                </span>
                <span className="text-xs font-medium text-slate-500">Always Explicit</span>
              </div>
              <div className="mt-4 space-y-3">
                {[
                  { label: 'Company Identity', badge: <StatusBadge status="VERIFIED" /> },
                  { label: 'Recruiter Affiliation', badge: <StatusBadge status="VERIFICATION_PENDING" /> },
                  { label: 'Listing Review', badge: <StatusBadge status="UNDER_REVIEW" /> },
                  { label: 'Automated Risk (Preliminary)', badge: <StatusBadge status="MODERATE_RISK" prefix="28/100" /> },
                  {
                    label: 'Community Reports',
                    badge: (
                      <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-xs font-semibold text-navy">
                        0 Active Reports
                      </span>
                    ),
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-white px-4 py-3"
                  >
                    <span className="text-xs font-semibold text-slate-600">{row.label}</span>
                    {row.badge}
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* VERIFIED COMPANY SHOWCASE & COMMUNITY WARNINGS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-2">
          {/* Verified Companies */}
          <div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-status-verified">
                  Verified Directory
                </p>
                <h2 className="mt-1 text-xl font-bold text-navy sm:text-2xl">
                  Verified Companies
                </h2>
              </div>
              <Link href="/companies" className="text-sm font-semibold text-royal hover:underline">
                View all
              </Link>
            </div>

            <div className="mt-5 space-y-3">
              {companies.length === 0 ? (
                <Card className="p-6 text-sm text-slate-500">
                  No verified companies found yet.
                </Card>
              ) : (
                companies.map((c) => (
                  <Link key={c.id} href={`/companies/${c.id}`} className="block">
                    <Card className="flex items-center justify-between p-4 transition-colors hover:border-royal/40">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-paleblue text-royal">
                          <Building2 className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-semibold text-navy">{c.name}</p>
                          <p className="text-xs text-slate-500">
                            {c.industry} &middot; {c.location}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={c.verificationStatus} />
                    </Card>
                  </Link>
                ))
              )}
            </div>
          </div>

          {/* Community Warnings */}
          <div>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-status-reported">
                  Community Protection
                </p>
                <h2 className="mt-1 text-xl font-bold text-navy sm:text-2xl">
                  Moderated Warnings
                </h2>
              </div>
              <Link href="/warnings" className="text-sm font-semibold text-royal hover:underline">
                All warnings
              </Link>
            </div>

            <div className="mt-5 space-y-3">
              {warnings.length === 0 ? (
                <Card className="p-6 text-sm text-slate-500">
                  No active moderated community warnings.
                </Card>
              ) : (
                warnings.map((w) => (
                  <Card key={w.id} className="border-rose-200/80 bg-rose-50/30 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusBadge status={w.severity} />
                      <span className="text-xs text-slate-500">{formatDate(w.publishedAt)}</span>
                    </div>
                    <h3 className="mt-2 font-semibold text-navy">{w.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{w.summary}</p>
                  </Card>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* TRUST & TRANSPARENCY + FAQ */}
      <section className="border-t border-slate-200/80 bg-white">
        <div className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-lavender text-royal">
              <Scale className="h-5 w-5" />
            </div>
            <h2 className="text-2xl font-bold text-navy sm:text-3xl">
              Frequently Asked Questions
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              How TrustHire protects candidates, respects due process, and secures evidence.
            </p>
          </div>

          <div className="mt-8 space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <Card key={item.q} className="overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-semibold text-navy hover:bg-surface"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen ? (
                    <div className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-600">
                      {item.a}
                    </div>
                  ) : null}
                </Card>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
