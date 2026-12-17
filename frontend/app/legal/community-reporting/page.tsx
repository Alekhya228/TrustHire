import React from 'react';
import { Card } from '@/components/ui/primitives';

export default function CommunityReportingPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <Card className="space-y-4 p-8">
        <h1 className="text-2xl font-bold text-navy">Community Reporting &amp; Anti-Abuse Policy</h1>
        <p className="text-sm leading-relaxed text-slate-600">
          To protect individuals and companies against false or retaliatory accusations, raw fraud
          reports are never published automatically. Every report enters confidential moderation,
          duplicate reports are grouped, and public advisories are issued only after evidence
          review. Organizations may appeal any advisory by submitting verification proof and appeal
          notes.
        </p>
      </Card>
    </div>
  );
}
