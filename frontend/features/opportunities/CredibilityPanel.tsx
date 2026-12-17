'use client';

import React, { useState } from 'react';
import {
  Building2,
  UserCheck,
  FileCheck2,
  Cpu,
  Flag,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  Calendar,
} from 'lucide-react';
import { Card } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDate } from '@/lib/utils';
import type { CredibilityPanelData } from '@/types';

export function CredibilityPanel({
  panel,
  compact = false,
}: {
  panel: CredibilityPanelData;
  compact?: boolean;
}) {
  const [showWhy, setShowWhy] = useState(!compact);

  const axes = [
    {
      label: 'Company Identity',
      icon: Building2,
      badge: <StatusBadge status={panel.companyIdentity} />,
    },
    {
      label: 'Recruiter Affiliation',
      icon: UserCheck,
      badge: <StatusBadge status={panel.recruiterAffiliation} />,
    },
    {
      label: 'Listing Review',
      icon: FileCheck2,
      badge: <StatusBadge status={panel.listingReview} />,
    },
    {
      label: 'Automated Risk (Preliminary)',
      icon: Cpu,
      badge: (
        <StatusBadge
          status={panel.automatedRisk.category}
          prefix={
            panel.automatedRisk.score !== null ? `${panel.automatedRisk.score}/100` : undefined
          }
        />
      ),
    },
    {
      label: 'Community Reports',
      icon: Flag,
      badge: (
        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
            panel.communityReports > 0
              ? 'border-rose-200 bg-rose-50 text-status-reported'
              : 'border-slate-200 bg-slate-50 text-slate-600'
          }`}
        >
          {panel.communityReports} Report{panel.communityReports === 1 ? '' : 's'}
        </span>
      ),
    },
  ];

  return (
    <Card className="border-slate-200/90 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-bold text-navy">Transparent Credibility Panel</h3>
          <p className="text-xs text-slate-500">
            Independent verification signals — never collapsed into a single misleading badge.
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Calendar className="h-3.5 w-3.5" />
          <span>Last review: {formatDate(panel.lastReviewDate)}</span>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {axes.map((axis) => {
          const Icon = axis.icon;
          return (
            <div
              key={axis.label}
              className="flex flex-col justify-between gap-2 rounded-xl border border-slate-100 bg-surface p-3"
            >
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <Icon className="h-3.5 w-3.5 text-royal" />
                <span>{axis.label}</span>
              </div>
              <div>{axis.badge}</div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 rounded-xl border border-lavender bg-lavender/40 p-3.5">
        <button
          type="button"
          onClick={() => setShowWhy((prev) => !prev)}
          className="flex w-full items-center justify-between text-left text-xs font-semibold text-navy"
        >
          <span className="flex items-center gap-1.5">
            <HelpCircle className="h-4 w-4 text-royal" />
            Why am I seeing these indicators?
          </span>
          {showWhy ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {showWhy ? (
          <div className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-slate-700">
            <ul className="list-disc space-y-1 pl-4">
              {panel.whyAmISeeingThisWarning.map((reason, idx) => (
                <li key={idx}>{reason}</li>
              ))}
            </ul>
            <p className="pt-1 text-[11px] text-slate-500">{panel.transparencyNotice}</p>
          </div>
        ) : null}
      </div>
    </Card>
  );
}
