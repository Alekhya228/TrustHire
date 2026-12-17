export type UserRole = 'JOB_SEEKER' | 'RECRUITER' | 'ADMIN' | 'SUPER_ADMIN';

export type VerificationStatus =
  | 'NOT_VERIFIED'
  | 'VERIFICATION_PENDING'
  | 'VERIFIED'
  | 'REJECTED'
  | 'SUSPENDED'
  | 'REVERIFICATION_REQUIRED';

export type ModerationStatus =
  | 'PENDING_REVIEW'
  | 'UNDER_REVIEW'
  | 'APPROVED'
  | 'FLAGGED'
  | 'REJECTED'
  | 'ARCHIVED';

export type RiskCategory = 'LOW_RISK' | 'MODERATE_RISK' | 'HIGH_RISK' | 'CRITICAL_RISK';

export type ReportStatus =
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'ADDITIONAL_INFO_REQUIRED'
  | 'INVESTIGATING'
  | 'CONFIRMED_VIOLATION'
  | 'UNSUBSTANTIATED'
  | 'RESOLVED'
  | 'REJECTED';

export interface UserProfileData {
  phone?: string | null;
  location?: string | null;
  universityOrOrg?: string | null;
  headline?: string | null;
  bio?: string | null;
  linkedinUrl?: string | null;
  preferredIndustries?: string[];
}

export interface AuthUser {
  id: string;
  firebaseUid: string;
  email: string;
  fullName: string;
  role: UserRole;
  accountStatus: 'ACTIVE' | 'SUSPENDED' | 'DEACTIVATED';
  emailVerified: boolean;
  profile?: UserProfileData | null;
  recruiterProfile?: {
    id: string;
    companyId?: string | null;
    identityVerificationStatus: VerificationStatus;
    companyAssociationStatus: VerificationStatus;
    company?: { id: string; name: string; slug: string; verificationStatus: VerificationStatus } | null;
  } | null;
}

export interface CredibilityPanelData {
  companyIdentity: VerificationStatus;
  recruiterAffiliation: VerificationStatus;
  recruiterIdentity: VerificationStatus;
  listingReview: ModerationStatus;
  automatedRisk: {
    category: RiskCategory | 'NOT_ASSESSED';
    score: number | null;
    isPreliminary: boolean;
  };
  communityReports: number;
  activeWarnings: number;
  lastReviewDate: string | null;
  whyAmISeeingThisWarning: string[];
  transparencyNotice: string;
}

export interface RiskAssessmentData {
  id: string;
  riskScore: number;
  riskCategory: RiskCategory;
  indicators: Array<{
    code: string;
    label: string;
    severity: RiskCategory;
    weight: number;
    matchedTerms?: string[];
  }>;
  explanations: string[];
  suggestedNextSteps: string[];
  disclaimer: string;
  assessedAt: string;
}
