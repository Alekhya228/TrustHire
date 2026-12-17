'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Building2, Search, MapPin, Globe, PlusCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { apiRequest } from '@/lib/api';
import { AlertBanner, Button, Card, Input, Select, Skeleton, Textarea } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';

interface CompanyCard {
  id: string;
  name: string;
  slug: string;
  officialWebsite?: string | null;
  businessEmailDomain?: string | null;
  industry: string;
  location: string;
  description: string;
  verificationStatus: string;
  _count: {
    opportunities: number;
    recruiters: number;
    communityWarnings: number;
  };
}

export default function CompaniesPage() {
  const { user } = useAuth();
  const [q, setQ] = useState('');
  const [industry, setIndustry] = useState('');
  const [location, setLocation] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('name_asc');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [items, setItems] = useState<CompanyCard[]>([]);
  const [loading, setLoading] = useState(true);

  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newWebsite, setNewWebsite] = useState('');
  const [newIndustry, setNewIndustry] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [createMsg, setCreateMsg] = useState<{ tone: 'success' | 'error'; msg: string } | null>(null);

  const loadCompanies = useCallback(async (pageNum = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (industry.trim()) params.set('industry', industry.trim());
      if (location.trim()) params.set('location', location.trim());
      if (status) params.set('status', status);
      params.set('sort', sort);
      params.set('page', String(pageNum));
      params.set('limit', '8');
      const res = await apiRequest<CompanyCard[]>(`/companies?${params.toString()}`);
      setItems(res.data);
      setTotalPages(res.meta?.totalPages || 1);
      setPage(res.meta?.page || 1);
    } finally {
      setLoading(false);
    }
  }, [q, industry, location, status, sort]);

  useEffect(() => {
    loadCompanies(1);
  }, []);

  const handleFilter = (e: React.FormEvent) => {
    e.preventDefault();
    loadCompanies(1);
  };

  const handleCreateCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateMsg(null);
    try {
      await apiRequest('/companies', {
        method: 'POST',
        body: JSON.stringify({
          name: newName,
          officialWebsite: newWebsite || undefined,
          industry: newIndustry,
          location: newLocation,
          description: newDesc,
        }),
      });
      setCreateMsg({ tone: 'success', msg: 'Company profile created (Not Verified until documents pass review).' });
      setShowCreate(false);
      setNewName('');
      setNewWebsite('');
      setNewIndustry('');
      setNewLocation('');
      setNewDesc('');
      loadCompanies(1);
    } catch (err) {
      setCreateMsg({ tone: 'error', msg: err instanceof Error ? err.message : 'Unable to create company' });
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-navy sm:text-3xl">Company Credibility Directory</h1>
          <p className="mt-1 text-sm text-slate-600">
            Only organizations that complete corporate domain and registration verification display as Verified.
          </p>
        </div>
        {user ? (
          <Button variant="secondary" onClick={() => setShowCreate((v) => !v)}>
            <PlusCircle className="h-4 w-4" />
            Register a Company
          </Button>
        ) : null}
      </div>

      {createMsg ? <AlertBanner tone={createMsg.tone} message={createMsg.msg} className="mt-4" /> : null}

      {showCreate ? (
        <Card className="mt-4 p-5">
          <h2 className="text-base font-bold text-navy">Add Organization to Directory</h2>
          <form onSubmit={handleCreateCompany} className="mt-4 grid gap-3 sm:grid-cols-2">
            <Input placeholder="Company Legal Name *" value={newName} onChange={(e) => setNewName(e.target.value)} required />
            <Input placeholder="Official Website (https://...)" value={newWebsite} onChange={(e) => setNewWebsite(e.target.value)} />
            <Input placeholder="Industry (e.g., FinTech) *" value={newIndustry} onChange={(e) => setNewIndustry(e.target.value)} required />
            <Input placeholder="Location (e.g., Bengaluru, India) *" value={newLocation} onChange={(e) => setNewLocation(e.target.value)} required />
            <div className="sm:col-span-2">
              <Textarea rows={3} placeholder="Company description (min 20 characters) *" value={newDesc} onChange={(e) => setNewDesc(e.target.value)} required />
            </div>
            <div className="sm:col-span-2 flex gap-2">
              <Button type="submit" size="sm">Create Company</Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setShowCreate(false)}>Cancel</Button>
            </div>
          </form>
        </Card>
      ) : null}

      <Card className="mt-6 p-4">
        <form onSubmit={handleFilter} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search company name or domain..."
              className="pl-10"
            />
          </div>
          <div className="lg:col-span-2">
            <Input value={industry} onChange={(e) => setIndustry(e.target.value)} placeholder="Industry" />
          </div>
          <div className="lg:col-span-2">
            <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" />
          </div>
          <div className="lg:col-span-2">
            <Select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="VERIFIED">Verified</option>
              <option value="VERIFICATION_PENDING">Verification Pending</option>
              <option value="NOT_VERIFIED">Not Verified</option>
              <option value="SUSPENDED">Suspended</option>
            </Select>
          </div>
          <div className="lg:col-span-2 flex gap-2">
            <Select value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="name_asc">Name (A-Z)</option>
              <option value="verified_recent">Recently Verified</option>
              <option value="newest">Newest</option>
            </Select>
            <Button type="submit" size="md">Filter</Button>
          </div>
        </form>
      </Card>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-44 w-full" />)
        ) : items.length === 0 ? (
          <Card className="col-span-2 p-8 text-center text-sm text-slate-500">
            No companies matched your filter criteria.
          </Card>
        ) : (
          items.map((c) => (
            <Link key={c.id} href={`/companies/${c.id}`}>
              <Card className="h-full p-5 transition-colors hover:border-royal/40">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-paleblue text-royal">
                      <Building2 className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-navy">{c.name}</h2>
                      <p className="text-xs text-slate-500">{c.industry}</p>
                    </div>
                  </div>
                  <StatusBadge status={c.verificationStatus} />
                </div>

                <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600">
                  {c.description}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <div className="flex items-center gap-3">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {c.location}
                    </span>
                    {c.businessEmailDomain ? (
                      <span className="flex items-center gap-1 font-mono text-navy">
                        <Globe className="h-3.5 w-3.5 text-royal" />
                        @{c.businessEmailDomain}
                      </span>
                    ) : null}
                  </div>
                  <span>
                    {c._count.recruiters} verified recruiter(s) &middot; {c._count.opportunities} listing(s)
                  </span>
                </div>
              </Card>
            </Link>
          ))
        )}
      </div>

      {totalPages > 1 ? (
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => loadCompanies(page - 1)}
          >
            <ChevronLeft className="h-4 w-4" /> Prev
          </Button>
          <span className="text-xs font-medium text-slate-600">
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => loadCompanies(page + 1)}
          >
            Next <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      ) : null}
    </div>
  );
}
