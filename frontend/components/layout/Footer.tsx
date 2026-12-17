import React from 'react';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-navy text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-white">
              <ShieldCheck className="h-5 w-5 text-trust" />
              <span className="text-lg font-bold">TrustHire</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              Apply with Confidence. Verify Before You Trust. Independent recruitment credibility
              infrastructure for students, job seekers, universities, and verified employers.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Verification Tools
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/opportunities" className="hover:text-white">
                  Verify an Opportunity
                </Link>
              </li>
              <li>
                <Link href="/opportunities/submit" className="hover:text-white">
                  Submit Opportunity Check
                </Link>
              </li>
              <li>
                <Link href="/companies" className="hover:text-white">
                  Verified Company Directory
                </Link>
              </li>
              <li>
                <Link href="/warnings" className="hover:text-white">
                  Community Warnings
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Safety &amp; Reporting
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/reports/new" className="hover:text-white">
                  Report Recruitment Fraud
                </Link>
              </li>
              <li>
                <Link href="/reports" className="hover:text-white">
                  Track Submitted Reports
                </Link>
              </li>
              <li>
                <Link href="/recruiter" className="hover:text-white">
                  Recruiter Verification
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white">
              Legal &amp; DPDP Governance
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/legal/privacy" className="hover:text-white">
                  Privacy Policy (DPDP Aligned)
                </Link>
              </li>
              <li>
                <Link href="/legal/terms" className="hover:text-white">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/legal/community-reporting" className="hover:text-white">
                  Community Reporting Policy
                </Link>
              </li>
              <li>
                <Link href="/legal/evidence-retention" className="hover:text-white">
                  Evidence Retention Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-slate-800 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
          <p>
            TrustHire separates verified identity, listing moderation, automated risk signals, and
            community reports.
          </p>
          <p>&copy; {new Date().getFullYear()} TrustHire. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
