import React from 'react';
import {
  ShieldCheck,
  Clock,
  AlertTriangle,
  ShieldAlert,
  MinusCircle,
  FileSearch,
  Ban,
} from 'lucide-react';
import { cn, formatEnumLabel } from '@/lib/utils';

type Tone = 'verified' | 'review' | 'suspicious' | 'reported' | 'neutral';

const TONE_MAP: Record<Tone, string> = {
  verified: 'border-emerald-200 bg-emerald-50 text-[#16A36A]',
  review: 'border-amber-200 bg-amber-50 text-[#B47816]',
  suspicious: 'border-orange-200 bg-orange-50 text-[#E47732]',
  reported: 'border-rose-200 bg-rose-50 text-[#DC4C64]',
  neutral: 'border-slate-200 bg-slate-100 text-[#64748B]',
};

function resolveTone(status: string): { tone: Tone; icon: React.ReactNode } {
  switch (status) {
    case 'VERIFIED':
    case 'APPROVED':
    case 'LOW_RISK':
    case 'RESOLVED':
      return { tone: 'verified', icon: <ShieldCheck className="h-3.5 w-3.5" /> };
    case 'VERIFICATION_PENDING':
    case 'PENDING_REVIEW':
    case 'UNDER_REVIEW':
    case 'SUBMITTED':
    case 'INVESTIGATING':
    case 'ADDITIONAL_INFO_REQUIRED':
    case 'REVERIFICATION_REQUIRED':
    case 'ADVISORY':
      return { tone: 'review', icon: <Clock className="h-3.5 w-3.5" /> };
    case 'MODERATE_RISK':
    case 'HIGH_RISK':
    case 'CAUTION':
    case 'APPEALED':
      return { tone: 'suspicious', icon: <AlertTriangle className="h-3.5 w-3.5" /> };
    case 'CRITICAL_RISK':
    case 'FLAGGED':
    case 'CONFIRMED_VIOLATION':
    case 'SUSPENDED':
    case 'REJECTED':
    case 'HIGH_ALERT':
      return { tone: 'reported', icon: <ShieldAlert className="h-3.5 w-3.5" /> };
    case 'NOT_VERIFIED':
    case 'NOT_ASSESSED':
      return { tone: 'neutral', icon: <MinusCircle className="h-3.5 w-3.5" /> };
    case 'UNSUBSTANTIATED':
    case 'ARCHIVED':
    case 'RETRACTED':
      return { tone: 'neutral', icon: <Ban className="h-3.5 w-3.5" /> };
    default:
      return { tone: 'neutral', icon: <FileSearch className="h-3.5 w-3.5" /> };
  }
}

export function StatusBadge({
  status,
  prefix,
  className,
}: {
  status: string;
  prefix?: string;
  className?: string;
}) {
  const { tone, icon } = resolveTone(status);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight whitespace-nowrap',
        TONE_MAP[tone],
        className
      )}
    >
      {icon}
      <span>{prefix ? `${prefix}: ` : ''}{formatEnumLabel(status)}</span>
    </span>
  );
}
