import {
  VerificationStatus,
  ModerationStatus,
  RiskCategory,
} from '@trusthire/database';

export interface CredibilityPanelInput {
  companyVerificationStatus?: VerificationStatus | null;
  recruiterIdentityStatus?: VerificationStatus | null;
  recruiterAssociationStatus?: VerificationStatus | null;
  listingModerationStatus: ModerationStatus;
  latestRiskCategory?: RiskCategory | null;
  latestRiskScore?: number | null;
  communityReportCount: number;
  activeWarningCount: number;
  lastReviewedAt?: Date | null;
}

export interface CredibilityPanel {
  companyIdentity: VerificationStatus;
  recruiterAffiliation: VerificationStatus;
  recruiterIdentity: VerificationStatus;
  listingReview: ModerationStatus;
  automatedRisk: {
    category: RiskCategory | 'NOT_ASSESSED';
    score: number | null;
    isPreliminary: true;
  };
  communityReports: number;
  activeWarnings: number;
  lastReviewDate: Date | null;
  whyAmISeeingThisWarning: string[];
  transparencyNotice: string;
}

/**
 * Builds TrustHire's transparent multi-axis credibility indicator.
 * Explicitly separates Company Identity, Recruiter Affiliation, Listing Review,
 * Automated Risk, and Community Reports rather than collapsing into a misleading badge.
 */
export function buildCredibilityPanel(input: CredibilityPanelInput): CredibilityPanel {
  const companyIdentity = input.companyVerificationStatus ?? VerificationStatus.NOT_VERIFIED;
  const recruiterAffiliation = input.recruiterAssociationStatus ?? VerificationStatus.NOT_VERIFIED;
  const recruiterIdentity = input.recruiterIdentityStatus ?? VerificationStatus.NOT_VERIFIED;

  const reasons: string[] = [];

  if (companyIdentity !== VerificationStatus.VERIFIED) {
    reasons.push(
      `Company identity is currently ${companyIdentity.replace(/_/g, ' ').toLowerCase()}. Only verified companies have passed corporate domain and registration checks.`
    );
  }
  if (recruiterAffiliation !== VerificationStatus.VERIFIED) {
    reasons.push(
      `Recruiter affiliation is ${recruiterAffiliation.replace(/_/g, ' ').toLowerCase()}. Even a verified recruiter identity does not automatically validate every listing.`
    );
  }
  if (
    input.listingModerationStatus === ModerationStatus.FLAGGED ||
    input.listingModerationStatus === ModerationStatus.REJECTED
  ) {
    reasons.push(
      `This listing is marked ${input.listingModerationStatus.toLowerCase()} by TrustHire moderators due to risk signals or corroborated reports.`
    );
  } else if (input.listingModerationStatus !== ModerationStatus.APPROVED) {
    reasons.push(
      `Listing moderation status is ${input.listingModerationStatus.replace(/_/g, ' ').toLowerCase()} and has not completed full moderator review.`
    );
  }
  if (
    input.latestRiskCategory === RiskCategory.HIGH_RISK ||
    input.latestRiskCategory === RiskCategory.CRITICAL_RISK
  ) {
    reasons.push(
      `Automated rule-based risk analysis flagged ${input.latestRiskCategory.replace(/_/g, ' ').toLowerCase()} signals (score ${input.latestRiskScore ?? 0}/100).`
    );
  }
  if (input.communityReportCount > 0) {
    reasons.push(
      `${input.communityReportCount} community fraud report(s) reference this opportunity or associated entity.`
    );
  }
  if (input.activeWarningCount > 0) {
    reasons.push(
      `${input.activeWarningCount} active moderator-issued public warning(s) exist for this company or listing.`
    );
  }

  if (reasons.length === 0) {
    reasons.push(
      'Company identity, recruiter association, and listing moderation are verified, and no active warnings exist. Still verify all interview communications originate from the official company domain.'
    );
  }

  return {
    companyIdentity,
    recruiterAffiliation,
    recruiterIdentity,
    listingReview: input.listingModerationStatus,
    automatedRisk: {
      category: input.latestRiskCategory ?? 'NOT_ASSESSED',
      score: input.latestRiskScore ?? null,
      isPreliminary: true,
    },
    communityReports: input.communityReportCount,
    activeWarnings: input.activeWarningCount,
    lastReviewDate: input.lastReviewedAt ?? null,
    whyAmISeeingThisWarning: reasons,
    transparencyNotice:
      'TrustHire separates identity verification, listing moderation, automated risk signals, and community reports so you can evaluate every dimension independently.',
  };
}
