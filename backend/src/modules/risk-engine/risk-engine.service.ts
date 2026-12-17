import { RiskCategory } from '@trusthire/database';
import { extractDomainFromEmail, extractDomainFromUrl } from '../../utils/sanitize';

export interface RiskRuleInput {
  code: string;
  name: string;
  category: string;
  patternOrKeywords: string[];
  weight: number;
  severity: RiskCategory;
  isActive: boolean;
}

export interface OpportunityRiskInput {
  title: string;
  description: string;
  companyName: string;
  companyWebsite?: string | null;
  recruiterEmail?: string | null;
  applicationUrl?: string | null;
  salaryOrStipend?: string | null;
  employmentType: string;
  asksRegistrationFee: boolean;
  registrationFeeAmount?: string | null;
  requiredDocuments?: string | null;
  advertisementSource: string;
  companyVerificationStatus?: string | null;
  duplicateCount?: number;
}

export interface DetectedIndicator {
  code: string;
  label: string;
  severity: RiskCategory;
  weight: number;
  matchedTerms?: string[];
}

export interface RiskAssessmentResult {
  riskScore: number;
  riskCategory: RiskCategory;
  indicators: DetectedIndicator[];
  explanations: string[];
  suggestedNextSteps: string[];
  engineVersion: string;
  assessmentType: string;
  disclaimer: string;
}

const FREE_WEBMAIL_DOMAINS = new Set([
  'gmail.com',
  'yahoo.com',
  'yahoo.co.in',
  'outlook.com',
  'hotmail.com',
  'proton.me',
  'protonmail.com',
  'rediffmail.com',
  'icloud.com',
]);

const SHORTENED_OR_MESSAGING_DOMAINS = [
  'bit.ly',
  'tinyurl.com',
  'cutt.ly',
  'shorturl.at',
  't.co',
  'wa.me',
  't.me',
  'forms.gle',
];

const DEFAULT_FALLBACK_RULES: RiskRuleInput[] = [
  {
    code: 'RULE_FEE_KEYWORDS',
    name: 'Upfront Registration or Training Fee Keywords',
    category: 'MONETARY_REQUEST',
    patternOrKeywords: [
      'pay registration fee',
      'registration fee',
      'immediate joining fee',
      'deposit refundable security',
      'refundable security amount',
      'training fee compulsory',
      'urgent payment required',
      'security deposit',
      'processing fee',
    ],
    weight: 35,
    severity: RiskCategory.CRITICAL_RISK,
    isActive: true,
  },
  {
    code: 'RULE_SENSITIVE_DATA_OTP',
    name: 'OTP / Banking Credential Solicitation',
    category: 'CREDENTIAL_HARVESTING',
    patternOrKeywords: ['share otp', 'send otp', 'bank login', 'cvv', 'upi pin'],
    weight: 35,
    severity: RiskCategory.CRITICAL_RISK,
    isActive: true,
  },
  {
    code: 'RULE_NO_INTERVIEW_GUARANTEE',
    name: 'No-Interview / Guaranteed Placement Claims',
    category: 'MISLEADING_PROMISE',
    patternOrKeywords: [
      'guaranteed placement',
      'no interview required',
      'direct offer without interview',
      'earn unrealistic salary',
      '100% job guarantee',
    ],
    weight: 22,
    severity: RiskCategory.HIGH_RISK,
    isActive: true,
  },
];

export const RISK_DISCLAIMER =
  'Preliminary automated assessment based on transparent rule-based heuristics. A higher score highlights warning signals to verify carefully and is not proof of fraud; a low score does not guarantee legitimacy.';

function classifyScore(score: number): RiskCategory {
  if (score >= 75) return RiskCategory.CRITICAL_RISK;
  if (score >= 50) return RiskCategory.HIGH_RISK;
  if (score >= 25) return RiskCategory.MODERATE_RISK;
  return RiskCategory.LOW_RISK;
}

function parseMonthlyNumericAmount(salaryText?: string | null): number | null {
  if (!salaryText) return null;
  const cleaned = salaryText.replace(/,/g, '').toLowerCase();
  const match = cleaned.match(/(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const value = Number(match[1]);
  if (Number.isNaN(value)) return null;
  if (cleaned.includes('lpa') || cleaned.includes('per annum')) {
    return (value * 100000) / 12;
  }
  return value;
}

/**
 * Pure, deterministic, explainable rule-based fraud-risk analyzer.
 * Modular interface allows plugging in an ML/NLP classifier later without changing callers.
 */
export function evaluateOpportunityRisk(
  input: OpportunityRiskInput,
  configuredRules?: RiskRuleInput[]
): RiskAssessmentResult {
  const rules = (configuredRules && configuredRules.length > 0
    ? configuredRules
    : DEFAULT_FALLBACK_RULES
  ).filter((r) => r.isActive);

  const combinedText = [
    input.title,
    input.description,
    input.salaryOrStipend || '',
    input.registrationFeeAmount || '',
    input.requiredDocuments || '',
    input.advertisementSource,
  ]
    .join(' ')
    .toLowerCase();

  const indicators: DetectedIndicator[] = [];
  const explanations: string[] = [];
  let rawScore = 0;

  // 1. Evaluate dynamic / configured keyword rules
  for (const rule of rules) {
    if (rule.code === 'RULE_FREE_WEBMAIL_RECRUITER' || rule.code === 'RULE_SHORTENED_URL') {
      continue; // Handled by dedicated structural pattern checks below using rule weights
    }
    const matched = rule.patternOrKeywords.filter((kw) =>
      combinedText.includes(kw.toLowerCase())
    );
    if (matched.length > 0) {
      rawScore += rule.weight;
      indicators.push({
        code: rule.code,
        label: rule.name,
        severity: rule.severity,
        weight: rule.weight,
        matchedTerms: matched,
      });
      explanations.push(
        `${rule.name} triggered by phrases: ${matched.slice(0, 4).map((m) => `"${m}"`).join(', ')}.`
      );
    }
  }

  // 2. Explicit registration / upfront fee flag
  if (input.asksRegistrationFee) {
    const feeWeight = 32;
    rawScore += feeWeight;
    indicators.push({
      code: 'UPFRONT_FEE_REQUESTED',
      label: 'Listing indicates an upfront registration or security fee',
      severity: RiskCategory.CRITICAL_RISK,
      weight: feeWeight,
      matchedTerms: input.registrationFeeAmount ? [input.registrationFeeAmount] : undefined,
    });
    explanations.push(
      'Legitimate employers do not require candidates to pay registration, onboarding, or refundable security fees before hiring.'
    );
  }

  // 3. Recruiter email vs company website domain checks
  const recruiterDomain = extractDomainFromEmail(input.recruiterEmail);
  const companyDomain = extractDomainFromUrl(input.companyWebsite);
  const webmailRule = rules.find((r) => r.code === 'RULE_FREE_WEBMAIL_RECRUITER');
  const webmailWeight = webmailRule?.weight ?? 18;

  if (recruiterDomain && FREE_WEBMAIL_DOMAINS.has(recruiterDomain)) {
    rawScore += webmailWeight;
    indicators.push({
      code: 'FREE_WEBMAIL_RECRUITER',
      label: `Recruiter contact uses personal/free email domain (${recruiterDomain})`,
      severity: RiskCategory.MODERATE_RISK,
      weight: webmailWeight,
      matchedTerms: [recruiterDomain],
    });
    explanations.push(
      `Recruiter email uses ${recruiterDomain} rather than an official corporate domain. Verify identity independently before sharing documents.`
    );
  } else if (
    recruiterDomain &&
    companyDomain &&
    recruiterDomain !== companyDomain &&
    !recruiterDomain.endsWith(`.${companyDomain}`)
  ) {
    const mismatchWeight = 16;
    rawScore += mismatchWeight;
    indicators.push({
      code: 'COMPANY_DOMAIN_MISMATCH',
      label: `Recruiter domain (${recruiterDomain}) differs from website (${companyDomain})`,
      severity: RiskCategory.MODERATE_RISK,
      weight: mismatchWeight,
      matchedTerms: [recruiterDomain, companyDomain],
    });
    explanations.push(
      `The recruiter email domain (${recruiterDomain}) does not match the listed company website (${companyDomain}). Some startups use staffing partners, so check company verification status.`
    );
  }

  // 4. Suspicious / shortened / messaging-only application URLs
  const appDomain = extractDomainFromUrl(input.applicationUrl);
  const urlRule = rules.find((r) => r.code === 'RULE_SHORTENED_URL');
  const urlWeight = urlRule?.weight ?? 14;
  if (
    input.applicationUrl &&
    (SHORTENED_OR_MESSAGING_DOMAINS.some((d) => input.applicationUrl!.toLowerCase().includes(d)) ||
      input.applicationUrl.startsWith('http://'))
  ) {
    rawScore += urlWeight;
    indicators.push({
      code: 'SUSPICIOUS_APPLICATION_URL',
      label: 'Application uses URL shortener, messaging redirect, or unencrypted HTTP',
      severity: RiskCategory.MODERATE_RISK,
      weight: urlWeight,
      matchedTerms: appDomain ? [appDomain] : [input.applicationUrl],
    });
    explanations.push(
      'Application link uses a URL shortener, chat redirect, or non-HTTPS endpoint, making the destination harder to verify.'
    );
  }

  // 5. Poorly specified job responsibilities
  if (input.description.trim().length < 120) {
    rawScore += 12;
    indicators.push({
      code: 'SPARSE_JOB_DESCRIPTION',
      label: 'Minimal or vague job responsibilities provided',
      severity: RiskCategory.LOW_RISK,
      weight: 12,
    });
    explanations.push(
      'Job description contains very little detail about day-to-day responsibilities, selection stages, or team structure.'
    );
  }

  // 6. Unrealistic internship / fresher compensation heuristic
  const estMonthly = parseMonthlyNumericAmount(input.salaryOrStipend);
  if (
    input.employmentType === 'INTERNSHIP' &&
    estMonthly !== null &&
    estMonthly >= 95000 &&
    input.companyVerificationStatus !== 'VERIFIED'
  ) {
    rawScore += 16;
    indicators.push({
      code: 'UNREALISTIC_INTERNSHIP_STIPEND',
      label: 'Unusually high internship stipend from an unverified entity',
      severity: RiskCategory.HIGH_RISK,
      weight: 16,
      matchedTerms: input.salaryOrStipend ? [input.salaryOrStipend] : undefined,
    });
    explanations.push(
      'Reported internship compensation is significantly above typical market benchmarks while the company is not yet verified.'
    );
  }

  // 7. Premature sensitive identity document collection
  const sensitiveDocTerms = ['aadhaar', 'pan card', 'passport scan', 'bank account', 'upi'];
  const matchedSensitiveDocs = sensitiveDocTerms.filter((t) =>
    (input.requiredDocuments || '').toLowerCase().includes(t)
  );
  if (matchedSensitiveDocs.length > 0) {
    rawScore += 20;
    indicators.push({
      code: 'PREMATURE_KYC_DOCS',
      label: 'Requests sensitive government ID or financial documents at application stage',
      severity: RiskCategory.HIGH_RISK,
      weight: 20,
      matchedTerms: matchedSensitiveDocs,
    });
    explanations.push(
      `Application asks for sensitive documents (${matchedSensitiveDocs.join(', ')}) before a formal verified offer.`
    );
  }

  // 8. Repeated advertisement content
  if ((input.duplicateCount || 0) > 0) {
    rawScore += 15;
    indicators.push({
      code: 'REPEATED_LISTING_CONTENT',
      label: 'Duplicate or repeatedly reposted opportunity detected',
      severity: RiskCategory.MODERATE_RISK,
      weight: 15,
    });
    explanations.push(
      'Identical or near-identical job content has already been submitted previously on TrustHire.'
    );
  }

  // 9. Company verification context adjustment (never single-handedly clears risk)
  if (input.companyVerificationStatus === 'VERIFICATION_PENDING') {
    rawScore += 8;
  } else if (input.companyVerificationStatus === 'SUSPENDED') {
    rawScore += 25;
    indicators.push({
      code: 'COMPANY_SUSPENDED',
      label: 'Associated company profile is currently suspended on TrustHire',
      severity: RiskCategory.CRITICAL_RISK,
      weight: 25,
    });
    explanations.push(
      'The referenced company profile has been suspended pending or following trust investigations.'
    );
  }

  const riskScore = Math.min(100, Math.max(0, rawScore));
  const riskCategory = classifyScore(riskScore);

  const suggestedNextSteps: string[] = [];
  if (riskCategory === RiskCategory.CRITICAL_RISK || riskCategory === RiskCategory.HIGH_RISK) {
    suggestedNextSteps.push(
      'Do NOT send registration fees, deposits, OTPs, or copies of Aadhaar/PAN/bank details.',
      'Cross-check the role directly on the company’s official careers website.',
      'Submit a fraud report with screenshots if someone pressured you for payment.'
    );
  } else if (riskCategory === RiskCategory.MODERATE_RISK) {
    suggestedNextSteps.push(
      'Confirm that interview correspondence comes from the company’s official domain.',
      'Check the company profile and recruiter verification badges separately before applying.'
    );
  } else {
    suggestedNextSteps.push(
      'Still verify interview invitations arrive from the official domain and never pay any fee.',
      'Review the 5-axis Credibility Panel before sharing personal documents.'
    );
  }

  if (explanations.length === 0) {
    explanations.push(
      'No suspicious keywords, fee requests, or structural domain anomalies were detected by rule checks.'
    );
  }

  return {
    riskScore,
    riskCategory,
    indicators,
    explanations,
    suggestedNextSteps,
    engineVersion: 'rule-engine-v1.0',
    assessmentType: 'RULE_BASED_PRELIMINARY',
    disclaimer: RISK_DISCLAIMER,
  };
}
