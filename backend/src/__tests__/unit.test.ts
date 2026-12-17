import { describe, expect, it, vi } from 'vitest';
import { RiskCategory, VerificationStatus, ModerationStatus, UserRole } from '@trusthire/database';
import { evaluateOpportunityRisk } from '../modules/risk-engine/risk-engine.service';
import { buildCredibilityPanel } from '../modules/credibility/credibility.service';
import { validateMagicBytes, redactEmail } from '../utils/sanitize';
import { requireRole } from '../middleware/auth.middleware';

describe('TrustHire Fraud Risk Engine (Unit)', () => {
  it('flags critical risk when upfront fees, OTP solicitation, and shortened URLs appear together', () => {
    const result = evaluateOpportunityRisk({
      title: 'Guaranteed Placement Remote Trainee — Immediate Joining Fee',
      description:
        'No interview required. Pay registration fee of INR 1999 and share OTP for fast onboarding. Training fee compulsory.',
      companyName: 'ScamCorp',
      companyWebsite: 'https://scamcorp.example',
      recruiterEmail: 'hr.scam@gmail.com',
      applicationUrl: 'https://bit.ly/fake-offer',
      salaryOrStipend: 'INR 120000 / month',
      employmentType: 'INTERNSHIP',
      asksRegistrationFee: true,
      registrationFeeAmount: 'INR 1999',
      requiredDocuments: 'Aadhaar, PAN card',
      advertisementSource: 'WhatsApp',
      companyVerificationStatus: 'NOT_VERIFIED',
      duplicateCount: 1,
    });

    expect(result.riskScore).toBeGreaterThanOrEqual(75);
    expect(result.riskCategory).toBe(RiskCategory.CRITICAL_RISK);
    expect(result.indicators.length).toBeGreaterThanOrEqual(4);
    expect(result.disclaimer).toContain('not proof of fraud');
  });

  it('never escalates to HIGH/CRITICAL solely from a single email domain mismatch', () => {
    const result = evaluateOpportunityRisk({
      title: 'Backend Engineer',
      description:
        'We are hiring a TypeScript and PostgreSQL backend engineer to build distributed observability APIs with three technical interview rounds and transparent compensation.',
      companyName: 'Startup Labs',
      companyWebsite: 'https://startuplabs.io',
      recruiterEmail: 'talent@partneragency.com',
      applicationUrl: 'https://startuplabs.io/careers',
      salaryOrStipend: 'INR 14 LPA',
      employmentType: 'FULL_TIME',
      asksRegistrationFee: false,
      advertisementSource: 'Official Site',
      companyVerificationStatus: 'VERIFIED',
    });

    expect(result.riskScore).toBeLessThan(25);
    expect(result.riskCategory).toBe(RiskCategory.LOW_RISK);
    expect(result.indicators.some((i) => i.code === 'COMPANY_DOMAIN_MISMATCH')).toBe(true);
  });
});

describe('5-Axis Credibility Panel (Unit)', () => {
  it('separates verified company identity from unreviewed listing and pending recruiter', () => {
    const panel = buildCredibilityPanel({
      companyVerificationStatus: VerificationStatus.VERIFIED,
      recruiterIdentityStatus: VerificationStatus.VERIFICATION_PENDING,
      recruiterAssociationStatus: VerificationStatus.VERIFICATION_PENDING,
      listingModerationStatus: ModerationStatus.PENDING_REVIEW,
      latestRiskCategory: RiskCategory.MODERATE_RISK,
      latestRiskScore: 32,
      communityReportCount: 2,
      activeWarningCount: 0,
      lastReviewedAt: null,
    });

    expect(panel.companyIdentity).toBe(VerificationStatus.VERIFIED);
    expect(panel.recruiterAffiliation).toBe(VerificationStatus.VERIFICATION_PENDING);
    expect(panel.listingReview).toBe(ModerationStatus.PENDING_REVIEW);
    expect(panel.communityReports).toBe(2);
    expect(panel.whyAmISeeingThisWarning.length).toBeGreaterThanOrEqual(3);
  });
});

describe('Security, Magic Bytes & RBAC Helpers (Unit)', () => {
  it('validates PNG and PDF magic bytes and rejects spoofed executables', () => {
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const validPdf = Buffer.from('%PDF-1.7\n...');
    const fakePng = Buffer.from('MZ\x90\x00executable');

    expect(validateMagicBytes('image/png', validPng)).toBe(true);
    expect(validateMagicBytes('application/pdf', validPdf)).toBe(true);
    expect(validateMagicBytes('image/png', fakePng)).toBe(false);
  });

  it('masks email PII properly', () => {
    expect(redactEmail('priya.nair@kestrelcloud.in')).toBe('pr***@kestrelcloud.in');
  });

  it('enforces RBAC role guards strictly', () => {
    const guard = requireRole(UserRole.ADMIN, UserRole.SUPER_ADMIN);
    const nextDenied = vi.fn();
    guard(
      { auth: { role: UserRole.JOB_SEEKER } } as any,
      {} as any,
      nextDenied
    );
    expect(nextDenied.mock.calls[0][0].statusCode).toBe(403);

    const nextAllowed = vi.fn();
    guard({ auth: { role: UserRole.ADMIN } } as any, {} as any, nextAllowed);
    expect(nextAllowed).toHaveBeenCalledWith();
  });
});
