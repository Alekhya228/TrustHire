'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  SearchCheck,
  Flag,
  Building2,
  Bookmark,
  ShieldAlert,
  ArrowRight,
  PlusCircle,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { apiRequest } from '@/lib/api';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { AlertBanner, Button, Card, Skeleton } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDate, formatEnumLabel } from '@/lib/utils';

interface DashboardData {
  metrics: {
    opportunitiesChecked: number;
    savedOpportunities: number;
    reportsSubmitted: number;
    unreadNotifications: number;
  };
  reportStatuses: Array<{
    id: string;
    reportCode: string;
    category: string;
    companyNameReported: string;
    status: string;
    priority: string;
    createdAt: string;
  }>;
  recentActivities: Array<{
    id: string;
    title: string;
    companyNameSnapshot: string;
    moderationStatus: string;
    createdAt: string;
    riskAssessments: Array<{ riskCategory: string; riskScore: number }>;
  }>;
  recommendedCompanies: Array<{
    id: string;
    name: string;
    industry: string;
    location: string;
    verificationStatus: string;
    _count: { opportunities: number };
  }>;
  latestWarnings: Array<{
    id: string;
    title: string;
    severity: string;
    summary: string;
    publishedAt: string;
  }>;
}

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    apiRequest<DashboardData>('/users/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, [authLoading, user]);

  if (!authLoading && !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Card className="p-8">
          <h1 className="text-xl font-bold text-navy">Sign in to access your dashboard</h1>
          <p className="mt-2 text-sm text-slate-600">
            Track submitted fraud reports, saved opportunities, and personalized verification activity.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/login">
              <Button>Sign In</Button>
            </Link>
            <Link href="/signup">
              <Button variant="outline">Create Account</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Welcome Banner */}
        <Card className="bg-gradient-to-r from-navy to-[#1d315c] p-6 text-white">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-paleblue/80">
                {user ? formatEnumLabel(user.role) : 'Member'} Workspace
              </p>
              <h1 className="mt-1 text-2xl font-bold">
                Welcome back, {user?.fullName || 'Member'}
              </h1>
              <p className="mt-1 text-sm text-slate-200">
                Verify opportunities, inspect credibility signals, and track moderation updates.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/opportunities/submit">
                <Button variant="secondary" size="sm">
                  <PlusCircle className="h-4 w-4" />
                  Verify a Job
                </Button>
              </Link>
              <Link href="/reports/new">
                <Button variant="danger" size="sm">
                  <Flag className="h-4 w-4" />
                  Report a Scam
                </Button>
              </Link>
            </div>
          </div>
        </Card>

        {error ? <AlertBanner tone="error" message={error} /> : null}

        {/* Quick Action Cards */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { href: '/opportunities', label: 'Verify a Job', icon: SearchCheck, desc: 'Search & inspect listings' },
            { href: '/reports/new', label: 'Report a Scam', icon: Flag, desc: 'Submit private evidence' },
            { href: '/companies', label: 'Explore Companies', icon: Building2, desc: 'Verified directory' },
            { href: '/reports', label: 'View My Reports', icon: ShieldAlert, desc: 'Track moderation status' },
          ].map((qa) => {
            const Icon = qa.icon;
            return (
              <Link key={qa.href} href={qa.href}>
                <Card className="flex items-center justify-between p-4 transition-colors hover:border-royal/40">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-lavender text-royal">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-navy">{qa.label}</p>
                      <p className="text-xs text-slate-500">{qa.desc}</p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400" />
                </Card>
              </Link>
            );
          })}
        </div>

        {/* Metrics */}
        {loading || !data ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i} className="p-5">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="mt-3 h-8 w-16" />
              </Card>
            ))}
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Opportunities Submitted
                </p>
                <p className="mt-2 text-3xl font-bold text-navy">
                  {data.metrics.opportunitiesChecked}
                </p>
              </Card>
              <Card className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Saved Opportunities
                </p>
                <p className="mt-2 flex items-center gap-2 text-3xl font-bold text-navy">
                  <Bookmark className="h-5 w-5 text-royal" />
                  {data.metrics.savedOpportunities}
                </p>
              </Card>
              <Card className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Reports Submitted
                </p>
                <p className="mt-2 text-3xl font-bold text-navy">{data.metrics.reportsSubmitted}</p>
              </Card>
              <Card className="p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Unread Alerts
                </p>
                <p className="mt-2 text-3xl font-bold text-royal">
                  {data.metrics.unreadNotifications}
                </p>
              </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Report Investigation Statuses */}
              <Card className="p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-navy">My Report Investigation Statuses</h2>
                  <Link href="/reports" className="text-xs font-semibold text-royal hover:underline">
                    View all
                  </Link>
                </div>
                <div className="mt-4 space-y-3">
                  {data.reportStatuses.length === 0 ? (
                    <p className="rounded-xl bg-surface p-4 text-xs text-slate-500">
                      You have not submitted any fraud reports yet.
                    </p>
                  ) : (
                    data.reportStatuses.map((rep) => (
                      <Link
                        key={rep.id}
                        href={`/reports/${rep.id}`}
                        className="flex items-center justify-between rounded-xl border border-slate-100 bg-surface p-3 hover:border-royal/30"
                      >
                        <div>
                          <p className="text-sm font-semibold text-navy">
                            {rep.reportCode} &middot; {rep.companyNameReported}
                          </p>
                          <p className="text-xs text-slate-500">
                            {formatEnumLabel(rep.category)} &middot; {formatDate(rep.createdAt)}
                          </p>
                        </div>
                        <StatusBadge status={rep.status} />
                      </Link>
                    ))
                  )}
                </div>
              </Card>

              {/* Recent Verification Activities */}
              <Card className="p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-navy">Recent Verification Activities</h2>
                  <Link
                    href="/opportunities"
                    className="text-xs font-semibold text-royal hover:underline"
                  >
                    Browse all
                  </Link>
                </div>
                <div className="mt-4 space-y-3">
                  {data.recentActivities.map((opp) => (
                    <Link
                      key={opp.id}
                      href={`/opportunities/${opp.id}`}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-surface p-3 hover:border-royal/30"
                    >
                      <div className="min-w-0 pr-3">
                        <p className="truncate text-sm font-semibold text-navy">{opp.title}</p>
                        <p className="text-xs text-slate-500">{opp.companyNameSnapshot}</p>
                      </div>
                      <StatusBadge
                        status={opp.riskAssessments[0]?.riskCategory || opp.moderationStatus}
                      />
                    </Link>
                  ))}
                </div>
              </Card>

              {/* Recommended Verified Companies */}
              <Card className="p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-navy">Recommended Verified Companies</h2>
                  <Link href="/companies" className="text-xs font-semibold text-royal hover:underline">
                    Directory
                  </Link>
                </div>
                <div className="mt-4 space-y-3">
                  {data.recommendedCompanies.map((c) => (
                    <Link
                      key={c.id}
                      href={`/companies/${c.id}`}
                      className="flex items-center justify-between rounded-xl border border-slate-100 bg-surface p-3 hover:border-royal/30"
                    >
                      <div>
                        <p className="text-sm font-semibold text-navy">{c.name}</p>
                        <p className="text-xs text-slate-500">
                          {c.industry} &middot; {c.location}
                        </p>
                      </div>
                      <StatusBadge status={c.verificationStatus} />
                    </Link>
                  ))}
                </div>
              </Card>

              {/* Latest Community Warnings */}
              <Card className="p-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-navy">Latest Community Warnings</h2>
                  <Link href="/warnings" className="text-xs font-semibold text-royal hover:underline">
                    See all
                  </Link>
                </div>
                <div className="mt-4 space-y-3">
                  {data.latestWarnings.length === 0 ? (
                    <p className="rounded-xl bg-surface p-4 text-xs text-slate-500">
                      No active community warnings at this moment.
                    </p>
                  ) : (
                    data.latestWarnings.map((w) => (
                      <div key={w.id} className="rounded-xl border border-rose-200 bg-rose-50/40 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <StatusBadge status={w.severity} />
                          <span className="text-[11px] text-slate-500">
                            {formatDate(w.publishedAt)}
                          </span>
                        </div>
                        <p className="mt-1.5 text-sm font-semibold text-navy">{w.title}</p>
                        <p className="mt-1 text-xs text-slate-600">{w.summary}</p>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            </div>
          </>
        )}
      </div>
    </DashboardShell>
  );
}
