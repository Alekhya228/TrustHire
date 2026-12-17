'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Search, PlusCircle, Building2, MapPin, ArrowRight } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { Button, Card, Input, Select, Skeleton } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatEnumLabel } from '@/lib/utils';
import type { CredibilityPanelData } from '@/types';

interface OpportunityItem {
  id: string;
  title: string;
  slug: string;
  companyNameSnapshot: string;
  employmentType: string;
  location: string;
  isRemote: boolean;
  salaryOrStipend?: string | null;
  asksRegistrationFee: boolean;
  moderationStatus: string;
  credibility: CredibilityPanelData;
}

function OpportunitiesContent() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const [q, setQ] = useState(initialQ);
  const [employmentType, setEmploymentType] = useState('');
  const [items, setItems] = useState<OpportunityItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchList = useCallback(async (query: string, type: string) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set('q', query.trim());
      if (type) params.set('employmentType', type);
      const res = await apiRequest<OpportunityItem[]>(`/opportunities?${params.toString()}`);
      setItems(res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchList(initialQ, '');
  }, [fetchList, initialQ]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchList(q, employmentType);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-navy sm:text-3xl">
            Verify Job &amp; Internship Opportunities
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Search by company name, recruiter name, job advertisement URL, title, or email domain.
          </p>
        </div>
        <Link href="/opportunities/submit">
          <Button>
            <PlusCircle className="h-4 w-4" />
            Submit Opportunity for Check
          </Button>
        </Link>
      </div>

      <Card className="mt-6 p-4">
        <form onSubmit={handleSubmit} className="grid gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-7">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search company, recruiter, URL, title, or domain..."
              className="pl-10"
            />
          </div>
          <div className="sm:col-span-3">
            <Select
              value={employmentType}
              onChange={(e) => setEmploymentType(e.target.value)}
            >
              <option value="">All Opportunity Types</option>
              <option value="FULL_TIME">Full Time</option>
              <option value="INTERNSHIP">Internship</option>
              <option value="CAMPUS_PLACEMENT">Campus Placement</option>
              <option value="FREELANCE">Freelance</option>
              <option value="PART_TIME">Part Time</option>
              <option value="CONTRACT">Contract</option>
            </Select>
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" className="w-full">
              Search
            </Button>
          </div>
        </form>
      </Card>

      <div className="mt-6 space-y-4">
        {loading ? (
          Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-36 w-full" />)
        ) : items.length === 0 ? (
          <Card className="p-10 text-center">
            <p className="text-base font-semibold text-navy">No matching opportunities found</p>
            <p className="mt-1 text-sm text-slate-500">
              Submit the advertisement details to run a preliminary rule-based risk scan and log it
              for moderation.
            </p>
            <Link href="/opportunities/submit" className="mt-4 inline-block">
              <Button>Submit Opportunity Check</Button>
            </Link>
          </Card>
        ) : (
          items.map((opp) => (
            <Card key={opp.id} className="p-5 transition-shadow hover:shadow-soft">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-lavender px-2.5 py-0.5 text-xs font-semibold text-royal">
                      {formatEnumLabel(opp.employmentType)}
                    </span>
                    <StatusBadge status={opp.moderationStatus} prefix="Review" />
                    <StatusBadge
                      status={opp.credibility.automatedRisk.category}
                      prefix={
                        opp.credibility.automatedRisk.score !== null
                          ? `Risk ${opp.credibility.automatedRisk.score}/100`
                          : 'Risk'
                      }
                    />
                  </div>

                  <Link href={`/opportunities/${opp.id}`} className="block">
                    <h2 className="text-lg font-bold text-navy hover:text-royal">{opp.title}</h2>
                  </Link>

                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
                    <span className="flex items-center gap-1">
                      <Building2 className="h-3.5 w-3.5 text-royal" />
                      {opp.companyNameSnapshot}
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {opp.location}
                    </span>
                    {opp.salaryOrStipend ? <span>Comp: {opp.salaryOrStipend}</span> : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 lg:shrink-0">
                  <StatusBadge status={opp.credibility.companyIdentity} prefix="Company" />
                  <Link href={`/opportunities/${opp.id}`}>
                    <Button variant="outline" size="sm">
                      Inspect Credibility
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

export default function OpportunitiesPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl p-8"><Skeleton className="h-64 w-full" /></div>}>
      <OpportunitiesContent />
    </Suspense>
  );
}
