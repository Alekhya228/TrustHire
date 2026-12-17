import React from 'react';
import { Card } from '@/components/ui/primitives';

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <Card className="space-y-4 p-8">
        <h1 className="text-2xl font-bold text-navy">Privacy Policy (DPDP-Aligned Design)</h1>
        <p className="text-sm leading-relaxed text-slate-600">
          TrustHire collects only the personal data strictly necessary to authenticate accounts,
          verify corporate and recruiter identities, evaluate job listings, and investigate
          user-submitted fraud reports. This platform is designed with Indian Digital Personal Data
          Protection (DPDP) principles in mind—purpose limitation, data minimization, and
          confidentiality—without claiming formal statutory certification.
        </p>
        <h2 className="text-base font-bold text-navy">1. Identity &amp; Authentication Data</h2>
        <p className="text-sm leading-relaxed text-slate-600">
          Passwords are managed externally by Firebase Authentication and are never stored in
          TrustHire’s PostgreSQL database.
        </p>
        <h2 className="text-base font-bold text-navy">2. Reporter Confidentiality</h2>
        <p className="text-sm leading-relaxed text-slate-600">
          Reporter identities, private contact details, and uploaded evidence files are restricted
          to the submitting user and authorized TrustHire moderators.
        </p>
      </Card>
    </div>
  );
}
