'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Lock, Upload, MessageSquare, Download } from 'lucide-react';
import { apiRequest, API_BASE_URL } from '@/lib/api';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { AlertBanner, Button, Card, Select, Skeleton, Textarea } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDate, formatEnumLabel } from '@/lib/utils';

interface ReportDetail {
  id: string;
  reportCode: string;
  category: string;
  companyNameReported: string;
  recruiterDetailsReported?: string | null;
  advertisementUrl?: string | null;
  description: string;
  incidentDate: string;
  status: string;
  priority: string;
  resolutionSummary?: string | null;
  createdAt: string;
  evidenceFiles: Array<{
    id: string;
    evidenceType: string;
    originalFileName: string;
    mimeType: string;
    fileSizeBytes: number;
    sha256Hash: string;
    createdAt: string;
  }>;
  comments: Array<{
    id: string;
    visibility: string;
    content: string;
    isAppealNote: boolean;
    createdAt: string;
    author: { fullName: string; role: string };
  }>;
}

export default function ReportDetailPage() {
  const params = useParams<{ id: string }>();
  const [report, setReport] = useState<ReportDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [isAppeal, setIsAppeal] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [evidenceType, setEvidenceType] = useState('SCREENSHOT');
  const [uploading, setUploading] = useState(false);

  const load = () => {
    apiRequest<ReportDetail>(`/reports/${params.id}`)
      .then((res) => setReport(res.data))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load report'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (params.id) load();
  }, [params.id]);

  const handleUploadEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !report) return;
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append('file', file);
      form.append('evidenceType', evidenceType);
      await apiRequest(`/reports/${report.id}/evidence`, {
        method: 'POST',
        body: form,
      });
      setFile(null);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleOpenEvidence = async (evidenceId: string, originalName: string) => {
    if (!report) return;
    try {
      const token =
        typeof window !== 'undefined' ? sessionStorage.getItem('trusthire_dev_token') : null;
      const res = await fetch(`${API_BASE_URL}/reports/${report.id}/evidence/${evidenceId}/access`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Access denied');
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const json = await res.json();
        if (json.data?.signedUrl) {
          window.open(json.data.signedUrl, '_blank', 'noopener,noreferrer');
          return;
        }
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = originalName;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to access private evidence');
    }
  };

  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!report || !commentText.trim()) return;
    await apiRequest(`/reports/${report.id}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content: commentText, isAppealNote: isAppeal }),
    });
    setCommentText('');
    setIsAppeal(false);
    load();
  };

  return (
    <DashboardShell>
      {loading ? (
        <Skeleton className="h-64 w-full" />
      ) : !report ? (
        <AlertBanner tone="error" message={error || 'Report not found or access restricted'} />
      ) : (
        <div className="space-y-6">
          {error ? <AlertBanner tone="error" message={error} /> : null}

          <Card className="p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <span className="font-mono text-xs font-bold text-royal">{report.reportCode}</span>
                <h1 className="mt-1 text-xl font-bold text-navy">{report.companyNameReported}</h1>
                <p className="text-xs text-slate-500">
                  {formatEnumLabel(report.category)} &middot; Incident {formatDate(report.incidentDate)}
                </p>
              </div>
              <StatusBadge status={report.status} />
            </div>

            <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {report.description}
            </p>

            {report.resolutionSummary ? (
              <AlertBanner
                tone="info"
                title="Moderation Summary"
                message={report.resolutionSummary}
                className="mt-4"
              />
            ) : null}
          </Card>

          <Card className="p-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-navy">
              <Lock className="h-4 w-4 text-royal" />
              Confidential Evidence Vault
            </h2>
            <div className="mt-3 space-y-2.5">
              {report.evidenceFiles.length === 0 ? (
                <p className="text-xs text-slate-500">No evidence attachments uploaded yet.</p>
              ) : (
                report.evidenceFiles.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-surface p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-navy">{ev.originalFileName}</p>
                      <p className="text-slate-500">
                        {formatEnumLabel(ev.evidenceType)} &middot; {(ev.fileSizeBytes / 1024).toFixed(1)} KB
                        &middot; SHA256: {ev.sha256Hash.slice(0, 12)}...
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenEvidence(ev.id, ev.originalFileName)}
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download Private File
                    </Button>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleUploadEvidence} className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
              <Select
                value={evidenceType}
                onChange={(e) => setEvidenceType(e.target.value)}
                className="w-auto text-xs"
              >
                <option value="SCREENSHOT">Screenshot</option>
                <option value="EMAIL_EVIDENCE">Email Evidence</option>
                <option value="OFFER_LETTER">Offer Letter</option>
                <option value="PAYMENT_RECEIPT">Payment Receipt</option>
                <option value="OTHER">Other</option>
              </Select>
              <input
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.pdf"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="text-xs text-slate-600"
              />
              <Button type="submit" size="sm" disabled={!file || uploading}>
                <Upload className="h-3.5 w-3.5" />
                {uploading ? 'Uploading...' : 'Add Evidence'}
              </Button>
            </form>
          </Card>

          <Card className="p-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-navy">
              <MessageSquare className="h-4 w-4 text-royal" />
              Investigation Updates &amp; Appeals
            </h2>
            <div className="mt-3 space-y-2.5">
              {report.comments.map((c) => (
                <div key={c.id} className="rounded-xl border border-slate-100 bg-surface p-3 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-navy">
                      {c.author.fullName} ({formatEnumLabel(c.author.role)})
                    </span>
                    <span className="text-slate-400">{formatDate(c.createdAt)}</span>
                  </div>
                  <p className="mt-1 text-slate-700">{c.content}</p>
                </div>
              ))}
            </div>
            <form onSubmit={handlePostComment} className="mt-4 space-y-3 border-t border-slate-100 pt-4">
              <Textarea
                rows={3}
                placeholder="Provide follow-up details or an appeal note for moderators..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                required
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
                  <input
                    type="checkbox"
                    checked={isAppeal}
                    onChange={(e) => setIsAppeal(e.target.checked)}
                  />
                  Mark as appeal / dispute clarification
                </label>
                <Button type="submit" size="sm">Post Note</Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </DashboardShell>
  );
}
