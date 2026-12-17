import React from 'react';
import { Card } from '@/components/ui/primitives';

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <Card className="space-y-4 p-8">
        <h1 className="text-2xl font-bold text-navy">Terms of Service</h1>
        <p className="text-sm leading-relaxed text-slate-600">
          TrustHire provides verification workflows, preliminary rule-based risk indicators, and
          moderated community advisories to help candidates evaluate opportunities before sharing
          sensitive documents or sending money.
        </p>
        <p className="text-sm leading-relaxed text-slate-600">
          Automated risk assessments are preliminary indicators only and do not constitute legal
          adjudication or guarantee complete safety. Users agree not to submit fabricated fraud
          reports, malicious files, or unauthorized personal data.
        </p>
      </Card>
    </div>
  );
}
