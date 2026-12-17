import React from 'react';
import { Card } from '@/components/ui/primitives';

export default function EvidenceRetentionPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <Card className="space-y-4 p-8">
        <h1 className="text-2xl font-bold text-navy">Evidence Retention &amp; Access Policy</h1>
        <p className="text-sm leading-relaxed text-slate-600">
          Uploaded screenshots, correspondence, and offer letters are validated by MIME type and
          magic-byte signatures, hashed with SHA-256, and stored in private authenticated storage.
          Access is logged in TrustHire’s security audit trail and limited to active moderation and
          appeal windows (default 180 days post-resolution, 365 days for active investigations).
        </p>
      </Card>
    </div>
  );
}
