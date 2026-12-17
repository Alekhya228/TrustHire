'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Flag, PlusCircle, FileText } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { apiRequest } from '@/lib/api';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { Button, Card, Skeleton } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDate, formatEnumLabel } from '@/lib/utils';

interface MyReportItem {
  id: string;
  reportCode: string;
  category: string;
  companyNameReported: string;
  status: string;
  priority: string;
  createdAt: string;
  _count: { evidenceFiles: number; comments: number };
}

export default function MyReportsPage() {
  const { user, loading: authLoading } = useAuth();
  const [reports, setReports] = useState<MyReportItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setLoading(false);
      return;
    }
    apiRequest<MyReportItem[]>('/reports/my')
      .then((res) => setReports(res.data))
      .finally(() => setLoading(false));
  }, [authLoading, user]);

  return (
    <DashboardShell>
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <Flag className="h-5 w-5 text-status-reported" />
            <div>
              <h1 className="text-xl font-bold text-navy">My Fraud Reports</h1>
              <p className="text-xs text-slate-500">
                Track investigation progress, upload additional evidence, and view moderator responses.
              </p>
            </div>
          </div>
          <Link href="/reports/new">
            <Button variant="danger" size="sm">
              <PlusCircle className="h-4 w-4" />
              New Fraud Report
            </Button>
          </Link>
        </div>

        <div className="mt-5 space-y-3">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)
          ) : !user ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-600">Sign in to view your submitted reports.</p>
              <Link href="/login" className="mt-3 inline-block">
                <Button size="sm">Sign In</Button>
              </Link>
            </div>
          ) : reports.length === 0 ? (
            <div className="rounded-xl bg-surface p-8 text-center">
              <p className="text-sm font-semibold text-navy">No reports submitted yet</p>
              <p className="mt-1 text-xs text-slate-500">
                If you encounter fee demands, fake offer letters, or impersonated recruiters, report
                them here.
              </p>
            </div>
          ) : (
            reports.map((rep) => (
              <Link
                key={rep.id}
                href={`/reports/${rep.id}`}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-surface p-4 transition-colors hover:border-royal/40 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-white px-2 py-0.5 font-mono text-xs font-bold text-navy border border-slate-200">
                      {rep.reportCode}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      {formatEnumLabel(rep.category)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm font-bold text-navy">{rep.companyNameReported}</p>
                  <p className="mt-0.5 flex items-center gap-3 text-xs text-slate-500">
                    <span>Filed {formatDate(rep.createdAt)}</span>
                    <span className="flex items-center gap-1">
                      <FileText className="h-3.5 w-3.5" />
                      {rep._count.evidenceFiles} evidence file(s)
                    </span>
                  </p>
                </div>
                <StatusBadge status={rep.status} />
              </Link>
            ))
          )}
        </div>
      </Card>
    </DashboardShell>
  );
}
