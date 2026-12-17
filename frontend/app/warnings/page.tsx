'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ShieldAlert, Flag, Scale } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { AlertBanner, Button, Card, Skeleton } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDate, formatEnumLabel } from '@/lib/utils';

interface WarningItem {
  id: string;
  title: string;
  summary: string;
  warningType: string;
  severity: string;
  evidenceSummary: string;
  publishedAt: string;
  company?: { id: string; name: string } | null;
}

interface CategoryStat {
  category: string;
  count: number;
}

export default function CommunityWarningsPage() {
  const [warnings, setWarnings] = useState<WarningItem[]>([]);
  const [stats, setStats] = useState<CategoryStat[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ warnings: WarningItem[]; aggregatedReportStats: CategoryStat[] }>('/warnings')
      .then((res) => {
        setWarnings(res.data.warnings);
        setStats(res.data.aggregatedReportStats);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-navy sm:text-3xl">
            Community Warnings &amp; Fraud Advisories
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Only moderator-verified, evidence-backed advisories are published here. Reporter
            identities are never disclosed.
          </p>
        </div>
        <Link href="/reports/new">
          <Button variant="danger">
            <Flag className="h-4 w-4" />
            Submit Confidential Report
          </Button>
        </Link>
      </div>

      <AlertBanner
        tone="info"
        title="Protection Against False Accusations"
        message="Unmoderated user accusations are never made public. Every advisory below passed evidence inspection and carries an appeal mechanism."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {loading ? (
            Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-44 w-full" />)
          ) : warnings.length === 0 ? (
            <Card className="p-8 text-center text-sm text-slate-500">
              No active public warnings at this time.
            </Card>
          ) : (
            warnings.map((w) => (
              <Card key={w.id} className="border-rose-200/80 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge status={w.severity} />
                  <span className="text-xs text-slate-500">
                    Published {formatDate(w.publishedAt)}
                  </span>
                </div>
                <h2 className="mt-3 text-lg font-bold text-navy">{w.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-700">{w.summary}</p>
                <div className="mt-4 rounded-xl bg-surface p-3 text-xs text-slate-600">
                  <span className="font-semibold text-navy">Moderator Evidence Summary: </span>
                  {w.evidenceSummary}
                </div>
                {w.company ? (
                  <div className="mt-3">
                    <Link
                      href={`/companies/${w.company.id}`}
                      className="text-xs font-semibold text-royal hover:underline"
                    >
                      Inspect Company Profile ({w.company.name})
                    </Link>
                  </div>
                ) : null}
              </Card>
            ))
          )}
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-base font-bold text-navy">
              <ShieldAlert className="h-4 w-4 text-status-reported" />
              Aggregated Report Categories
            </h2>
            <div className="mt-4 space-y-2.5">
              {stats.length === 0 ? (
                <p className="text-xs text-slate-500">No reports logged yet.</p>
              ) : (
                stats.map((s) => (
                  <div
                    key={s.category}
                    className="flex items-center justify-between rounded-xl bg-surface px-3 py-2.5 text-xs"
                  >
                    <span className="font-medium text-navy">{formatEnumLabel(s.category)}</span>
                    <span className="rounded-full bg-white px-2 py-0.5 font-bold text-royal border border-slate-200">
                      {s.count}
                    </span>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-navy">
              <Scale className="h-4 w-4 text-royal" />
              Due Process &amp; Appeals
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Organizations affected by an advisory can submit corporate verification proof and
              appeal notes for formal review under our{' '}
              <Link href="/legal/community-reporting" className="font-semibold text-royal underline">
                Community Reporting Policy
              </Link>
              .
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
