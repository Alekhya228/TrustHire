'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Users,
  Building2,
  Flag,
  Briefcase,
  AlertTriangle,
  Activity,
  Sliders,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { apiRequest } from '@/lib/api';
import { DashboardShell } from '@/components/layout/DashboardShell';
import {
  AlertBanner,
  Button,
  Card,
  Input,
  Select,
  Skeleton,
  Textarea,
} from '@/components/ui/primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDate, formatEnumLabel } from '@/lib/utils';

type TabKey =
  | 'overview'
  | 'verifications'
  | 'reports'
  | 'opportunities'
  | 'warnings'
  | 'users'
  | 'rules'
  | 'audit';

interface AdminDashboardData {
  metrics: {
    totalUsers: number;
    totalCompanies: number;
    totalRecruiters: number;
    totalOpportunities: number;
    pendingVerificationRequests: number;
    pendingFraudReports: number;
    confirmedViolations: number;
    opportunitiesRequiringReview: number;
  };
  visualizations: {
    reportsOverTime: Array<{ month: string; count: number }>;
    reportCategories: Array<{ category: string; count: number }>;
    riskDistribution: Array<{ riskCategory: string; count: number }>;
    verificationBreakdown: { pendingCompanyVerifs: number; pendingRecruiterVerifs: number };
    moderationActivity: Array<{
      id: string;
      actionType: string;
      targetType: string;
      notes?: string | null;
      createdAt: string;
      admin: { fullName: string; role: string };
    }>;
  };
}

interface AdminCompanyVerification {
  id: string;
  status: string;
  officialEmailUsed: string;
  domainProofNotes?: string | null;
  company: { name: string };
}

interface AdminRecruiterVerification {
  id: string;
  status: string;
  notes?: string | null;
  recruiter: { fullName: string; position: string; professionalEmail: string };
}

interface AdminReportRow {
  id: string;
  reportCode: string;
  companyNameReported: string;
  category: string;
  status: string;
  description: string;
  _count: { evidenceFiles: number };
}

interface AdminOpportunityRow {
  id: string;
  title: string;
  companyNameSnapshot: string;
  moderationStatus: string;
  submittedBy: { fullName: string };
}

interface AdminUserRow {
  id: string;
  fullName: string;
  email: string;
  role: string;
  accountStatus: string;
}

interface AdminFraudRuleRow {
  id: string;
  code: string;
  name: string;
  description: string;
  weight: number;
  isActive: boolean;
}

interface AdminAuditLogRow {
  id: string;
  action: string;
  resourceType: string;
  actorRole?: string | null;
  createdAt: string;
  actor?: { fullName: string } | null;
}

export default function AdminDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<TabKey>('overview');
  const [dashboard, setDashboard] = useState<AdminDashboardData | null>(null);
  const [verifications, setVerifications] = useState<{
    companyVerifications: AdminCompanyVerification[];
    recruiterVerifications: AdminRecruiterVerification[];
  } | null>(null);
  const [reports, setReports] = useState<AdminReportRow[]>([]);
  const [opportunities, setOpportunities] = useState<AdminOpportunityRow[]>([]);
  const [usersList, setUsersList] = useState<AdminUserRow[]>([]);
  const [rules, setRules] = useState<AdminFraudRuleRow[]>([]);
  const [auditData, setAuditData] = useState<{
    auditLogs: AdminAuditLogRow[];
    adminActions: unknown[];
  } | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; msg: string } | null>(null);
  const [loading, setLoading] = useState(true);

  // Issue Warning form state
  const [warnTitle, setWarnTitle] = useState('');
  const [warnSummary, setWarnSummary] = useState('');
  const [warnEvidence, setWarnEvidence] = useState('');
  const [warnSeverity, setWarnSeverity] = useState<'ADVISORY' | 'CAUTION' | 'HIGH_ALERT'>('CAUTION');
  const [warnType, setWarnType] = useState('REGISTRATION_FEE_SCAM');

  const isAuthorized = user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN');
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, verifRes, repRes, oppRes, usrRes, audRes] = await Promise.all([
        apiRequest<AdminDashboardData>('/admin/dashboard'),
        apiRequest<{
          companyVerifications: AdminCompanyVerification[];
          recruiterVerifications: AdminRecruiterVerification[];
        }>('/admin/verifications'),
        apiRequest<AdminReportRow[]>('/admin/reports'),
        apiRequest<AdminOpportunityRow[]>('/admin/opportunities'),
        apiRequest<AdminUserRow[]>('/admin/users'),
        apiRequest<{ auditLogs: AdminAuditLogRow[]; adminActions: unknown[] }>(
          '/admin/audit-logs'
        ),
      ]);
      setDashboard(dashRes.data);
      setVerifications(verifRes.data);
      setReports(repRes.data);
      setOpportunities(oppRes.data);
      setUsersList(usrRes.data);
      setAuditData(audRes.data);

      if (user?.role === 'SUPER_ADMIN') {
        const rulesRes = await apiRequest<AdminFraudRuleRow[]>('/admin/rules');
        setRules(rulesRes.data);
      }
    } catch (err) {
      setFeedback({
        tone: 'error',
        msg: err instanceof Error ? err.message : 'Unable to load moderation data',
      });
    } finally {
      setLoading(false);
    }
  }, [user?.role]);

  useEffect(() => {
    if (!authLoading && isAuthorized) {
      loadAll();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, isAuthorized, loadAll]);

  if (!authLoading && !isAuthorized) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Card className="p-8">
          <h1 className="text-xl font-bold text-navy">Administrator Access Required</h1>
          <p className="mt-2 text-sm text-slate-600">
            This console is restricted to verified TrustHire Admin and Super Admin accounts.
          </p>
          <Link href="/login" className="mt-5 inline-block">
            <Button>Sign In</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const decideVerification = async (
    id: string,
    type: 'company' | 'recruiter',
    status: 'VERIFIED' | 'REJECTED' | 'SUSPENDED'
  ) => {
    setFeedback(null);
    try {
      await apiRequest(`/admin/verifications/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          type,
          status,
          reviewerNotes: `Moderator decision: ${status} on ${new Date().toISOString()}`,
        }),
      });
      setFeedback({ tone: 'success', msg: `${formatEnumLabel(type)} verification marked ${status}.` });
      loadAll();
    } catch (err) {
      setFeedback({ tone: 'error', msg: err instanceof Error ? err.message : 'Action failed' });
    }
  };

  const updateReportStatus = async (id: string, status: string, escalate = false) => {
    setFeedback(null);
    try {
      await apiRequest(`/admin/reports/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          escalate,
          resolutionSummary: `Reviewed by ${user?.fullName}: status updated to ${status}.`,
        }),
      });
      setFeedback({ tone: 'success', msg: `Report updated to ${formatEnumLabel(status)}.` });
      loadAll();
    } catch (err) {
      setFeedback({ tone: 'error', msg: err instanceof Error ? err.message : 'Update failed' });
    }
  };

  const moderateOpp = async (id: string, moderationStatus: 'APPROVED' | 'FLAGGED' | 'REJECTED') => {
    setFeedback(null);
    try {
      await apiRequest(`/admin/opportunities/${id}/moderation`, {
        method: 'PATCH',
        body: JSON.stringify({
          moderationStatus,
          moderationNotes: `Moderated by ${user?.fullName}: ${moderationStatus}`,
        }),
      });
      setFeedback({ tone: 'success', msg: `Opportunity marked ${moderationStatus}.` });
      loadAll();
    } catch (err) {
      setFeedback({ tone: 'error', msg: err instanceof Error ? err.message : 'Moderation failed' });
    }
  };

  const handleIssueWarning = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await apiRequest('/admin/warnings', {
        method: 'POST',
        body: JSON.stringify({
          title: warnTitle,
          summary: warnSummary,
          evidenceSummary: warnEvidence,
          severity: warnSeverity,
          warningType: warnType,
        }),
      });
      setWarnTitle('');
      setWarnSummary('');
      setWarnEvidence('');
      setFeedback({ tone: 'success', msg: 'Public community warning issued and logged.' });
      loadAll();
    } catch (err) {
      setFeedback({ tone: 'error', msg: err instanceof Error ? err.message : 'Unable to issue warning' });
    }
  };

  const toggleUserStatus = async (id: string, nextStatus: 'ACTIVE' | 'SUSPENDED') => {
    setFeedback(null);
    try {
      await apiRequest(`/admin/users/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ accountStatus: nextStatus, reason: 'Admin moderation action' }),
      });
      setFeedback({ tone: 'success', msg: `User status updated to ${nextStatus}.` });
      loadAll();
    } catch (err) {
      setFeedback({ tone: 'error', msg: err instanceof Error ? err.message : 'Update failed' });
    }
  };

  const updateUserRole = async (id: string, role: string) => {
    setFeedback(null);
    try {
      await apiRequest(`/admin/users/${id}/role`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      setFeedback({ tone: 'success', msg: `User role changed to ${role}.` });
      loadAll();
    } catch (err) {
      setFeedback({ tone: 'error', msg: err instanceof Error ? err.message : 'Role update failed' });
    }
  };

  const toggleRule = async (ruleId: string, currentActive: boolean) => {
    try {
      await apiRequest(`/admin/rules/${ruleId}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive: !currentActive }),
      });
      setFeedback({ tone: 'success', msg: 'Fraud detection rule updated.' });
      loadAll();
    } catch (err) {
      setFeedback({ tone: 'error', msg: err instanceof Error ? err.message : 'Rule update failed' });
    }
  };

  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: 'overview', label: 'Analytics Overview' },
    { key: 'verifications', label: 'Verifications' },
    { key: 'reports', label: 'Fraud Reports' },
    { key: 'opportunities', label: 'Listings Queue' },
    { key: 'warnings', label: 'Issue Warning' },
    { key: 'users', label: 'Users' },
    ...(isSuperAdmin ? [{ key: 'rules' as TabKey, label: 'Fraud Rules' }] : []),
    { key: 'audit', label: 'Audit Trail' },
  ];

  return (
    <DashboardShell>
      <div className="space-y-6">
        <Card className="p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy text-white">
                <ShieldCheck className="h-5 w-5 text-paleblue" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-navy">Admin Moderation Console</h1>
                <p className="text-xs text-slate-500">
                  Signed in as {user?.fullName} ({formatEnumLabel(user?.role)}) &middot; Every
                  decision is recorded in the audit log.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-4">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                  tab === t.key
                    ? 'bg-royal text-white'
                    : 'bg-surface text-slate-600 hover:bg-lavender hover:text-navy'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </Card>

        {feedback ? <AlertBanner tone={feedback.tone} message={feedback.msg} /> : null}

        {loading || !dashboard ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        ) : null}

        {tab === 'overview' && dashboard ? (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: 'Total Users', val: dashboard.metrics.totalUsers, icon: Users },
                { label: 'Total Companies', val: dashboard.metrics.totalCompanies, icon: Building2 },
                { label: 'Total Recruiters', val: dashboard.metrics.totalRecruiters, icon: Briefcase },
                { label: 'Total Opportunities', val: dashboard.metrics.totalOpportunities, icon: Activity },
                { label: 'Pending Verifications', val: dashboard.metrics.pendingVerificationRequests, icon: ShieldCheck },
                { label: 'Pending Fraud Reports', val: dashboard.metrics.pendingFraudReports, icon: Flag },
                { label: 'Confirmed Violations', val: dashboard.metrics.confirmedViolations, icon: AlertTriangle },
                { label: 'Listings Needing Review', val: dashboard.metrics.opportunitiesRequiringReview, icon: Sliders },
              ].map((m) => {
                const Icon = m.icon;
                return (
                  <Card key={m.label} className="p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500">{m.label}</span>
                      <Icon className="h-4 w-4 text-royal" />
                    </div>
                    <p className="mt-2 text-2xl font-bold text-navy">{m.val}</p>
                  </Card>
                );
              })}
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card className="p-5">
                <h2 className="text-sm font-bold text-navy">Report Categories Distribution</h2>
                <div className="mt-4 space-y-2.5">
                  {dashboard.visualizations.reportCategories.map((c) => (
                    <div key={c.category} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-navy">{formatEnumLabel(c.category)}</span>
                        <span className="font-bold text-royal">{c.count}</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-surface">
                        <div
                          className="h-full rounded-full bg-royal"
                          style={{ width: `${Math.min(100, c.count * 25)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-5">
                <h2 className="text-sm font-bold text-navy">Opportunity Risk Distribution</h2>
                <div className="mt-4 space-y-2.5">
                  {dashboard.visualizations.riskDistribution.map((r) => (
                    <div
                      key={r.riskCategory}
                      className="flex items-center justify-between rounded-xl bg-surface p-3 text-xs"
                    >
                      <StatusBadge status={r.riskCategory} />
                      <span className="font-bold text-navy">{r.count} assessment(s)</span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        ) : null}

        {tab === 'verifications' && verifications ? (
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <h2 className="text-base font-bold text-navy">Company Verification Requests</h2>
              <div className="mt-3 space-y-3">
                {verifications.companyVerifications.map((v) => (
                  <div key={v.id} className="rounded-xl border border-slate-200/80 bg-surface p-4 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-navy">{v.company.name}</span>
                      <StatusBadge status={v.status} />
                    </div>
                    <p className="mt-1 text-slate-600">Email: {v.officialEmailUsed}</p>
                    <p className="mt-1 text-slate-600">{v.domainProofNotes}</p>
                    <div className="mt-3 flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => decideVerification(v.id, 'company', 'VERIFIED')}
                      >
                        Approve
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => decideVerification(v.id, 'company', 'REJECTED')}
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-5">
              <h2 className="text-base font-bold text-navy">Recruiter Verification Requests</h2>
              <div className="mt-3 space-y-3">
                {verifications.recruiterVerifications.map((v) => (
                  <div key={v.id} className="rounded-xl border border-slate-200/80 bg-surface p-4 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-navy">{v.recruiter.fullName}</span>
                      <StatusBadge status={v.status} />
                    </div>
                    <p className="mt-1 text-slate-600">
                      {v.recruiter.position} &middot; {v.recruiter.professionalEmail}
                    </p>
                    <p className="mt-1 text-slate-600">{v.notes}</p>
                    <div className="mt-3 flex gap-2">
                      <Button
                        size="sm"
                        onClick={() => decideVerification(v.id, 'recruiter', 'VERIFIED')}
                      >
                        Approve
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => decideVerification(v.id, 'recruiter', 'REJECTED')}
                      >
                        Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        ) : null}

        {tab === 'reports' ? (
          <Card className="p-5">
            <h2 className="text-base font-bold text-navy">Fraud Reports Queue</h2>
            <div className="mt-4 space-y-3">
              {reports.map((rep) => (
                <div key={rep.id} className="rounded-xl border border-slate-200/80 bg-surface p-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-royal">{rep.reportCode}</span>
                      <span className="ml-2 font-bold text-navy">{rep.companyNameReported}</span>
                      <span className="ml-2 text-slate-500">({formatEnumLabel(rep.category)})</span>
                    </div>
                    <StatusBadge status={rep.status} />
                  </div>
                  <p className="mt-2 text-slate-700">{rep.description}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <Link href={`/reports/${rep.id}`}>
                      <Button variant="outline" size="sm">Inspect Evidence ({rep._count.evidenceFiles})</Button>
                    </Link>
                    <Button size="sm" onClick={() => updateReportStatus(rep.id, 'INVESTIGATING')}>
                      Mark Investigating
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => updateReportStatus(rep.id, 'CONFIRMED_VIOLATION', true)}
                    >
                      Confirm &amp; Escalate
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => updateReportStatus(rep.id, 'UNSUBSTANTIATED')}
                    >
                      Unsubstantiated
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ) : null}

        {tab === 'opportunities' ? (
          <Card className="p-5">
            <h2 className="text-base font-bold text-navy">Opportunity Moderation Queue</h2>
            <div className="mt-4 space-y-3">
              {opportunities.map((opp) => (
                <div key={opp.id} className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-surface p-4 sm:flex-row sm:items-center">
                  <div>
                    <Link href={`/opportunities/${opp.id}`} className="text-sm font-bold text-navy hover:text-royal">
                      {opp.title}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {opp.companyNameSnapshot} &middot; Submitted by {opp.submittedBy.fullName}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={opp.moderationStatus} />
                    <Button size="sm" onClick={() => moderateOpp(opp.id, 'APPROVED')}>Approve</Button>
                    <Button variant="danger" size="sm" onClick={() => moderateOpp(opp.id, 'FLAGGED')}>Flag</Button>
                    <Button variant="outline" size="sm" onClick={() => moderateOpp(opp.id, 'REJECTED')}>Reject</Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ) : null}

        {tab === 'warnings' ? (
          <Card className="p-6">
            <h2 className="text-base font-bold text-navy">Issue Evidence-Backed Public Warning</h2>
            <form onSubmit={handleIssueWarning} className="mt-4 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <Input placeholder="Warning Title *" value={warnTitle} onChange={(e) => setWarnTitle(e.target.value)} required />
                <Select
                  value={warnSeverity}
                  onChange={(e) =>
                    setWarnSeverity(e.target.value as 'ADVISORY' | 'CAUTION' | 'HIGH_ALERT')
                  }
                >
                  <option value="ADVISORY">Advisory</option>
                  <option value="CAUTION">Caution</option>
                  <option value="HIGH_ALERT">High Alert</option>
                </Select>
              </div>
              <Input placeholder="Warning Category (e.g., REGISTRATION_FEE_SCAM)" value={warnType} onChange={(e) => setWarnType(e.target.value)} required />
              <Textarea rows={3} placeholder="Public summary (never include private reporter PII) *" value={warnSummary} onChange={(e) => setWarnSummary(e.target.value)} required />
              <Textarea rows={2} placeholder="Moderator evidence verification summary *" value={warnEvidence} onChange={(e) => setWarnEvidence(e.target.value)} required />
              <Button type="submit" variant="danger">Publish Public Warning</Button>
            </form>
          </Card>
        ) : null}

        {tab === 'users' ? (
          <Card className="p-5">
            <h2 className="text-base font-bold text-navy">User Account Management</h2>
            <div className="mt-4 space-y-2.5">
              {usersList.map((u) => (
                <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-surface p-3 text-xs">
                  <div>
                    <p className="font-bold text-navy">{u.fullName}</p>
                    <p className="text-slate-500">{u.email} &middot; {u.role} &middot; {u.accountStatus}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {isSuperAdmin ? (
                      <Select
                        value={u.role}
                        onChange={(e) => updateUserRole(u.id, e.target.value)}
                        className="w-auto py-1 text-xs"
                      >
                        <option value="JOB_SEEKER">JOB_SEEKER</option>
                        <option value="RECRUITER">RECRUITER</option>
                        <option value="ADMIN">ADMIN</option>
                        <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                      </Select>
                    ) : null}
                    {u.id !== user?.id ? (
                      <Button
                        size="sm"
                        variant={u.accountStatus === 'ACTIVE' ? 'danger' : 'secondary'}
                        onClick={() =>
                          toggleUserStatus(u.id, u.accountStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE')
                        }
                      >
                        {u.accountStatus === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ) : null}

        {tab === 'rules' && isSuperAdmin ? (
          <Card className="p-5">
            <h2 className="text-base font-bold text-navy">Super Admin Fraud Detection Rules</h2>
            <div className="mt-4 space-y-3">
              {rules.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-surface p-4 text-xs">
                  <div>
                    <p className="font-bold text-navy">{r.name} ({r.code})</p>
                    <p className="text-slate-600">{r.description} &middot; Weight: {r.weight}</p>
                  </div>
                  <Button
                    size="sm"
                    variant={r.isActive ? 'secondary' : 'outline'}
                    onClick={() => toggleRule(r.id, r.isActive)}
                  >
                    {r.isActive ? 'Active (Click to Disable)' : 'Disabled (Click to Enable)'}
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        ) : null}

        {tab === 'audit' && auditData ? (
          <Card className="p-5">
            <h2 className="text-base font-bold text-navy">Security &amp; Moderation Audit Trail</h2>
            <div className="mt-4 space-y-2">
              {auditData.auditLogs.map((log) => (
                <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface px-3 py-2 text-xs">
                  <div>
                    <span className="font-mono font-semibold text-royal">{log.action}</span>
                    <span className="ml-2 text-navy">{log.resourceType}</span>
                    <span className="ml-2 text-slate-500">
                      by {log.actor?.fullName || 'System'} ({log.actorRole || 'ANON'})
                    </span>
                  </div>
                  <span className="text-slate-400">{formatDate(log.createdAt)}</span>
                </div>
              ))}
            </div>
          </Card>
        ) : null}
      </div>
    </DashboardShell>
  );
}
