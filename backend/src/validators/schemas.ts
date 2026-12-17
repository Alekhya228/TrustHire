import { z } from 'zod';

export const authSyncSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  accountType: z.enum(['JOB_SEEKER', 'RECRUITER']).default('JOB_SEEKER'),
  phone: z.string().trim().max(30).optional(),
  location: z.string().trim().max(120).optional(),
  universityOrOrg: z.string().trim().max(160).optional(),
});

export const devTokenSchema = z.object({
  email: z.string().email(),
  fullName: z.string().trim().min(2).max(120).optional(),
  accountType: z.enum(['JOB_SEEKER', 'RECRUITER']).optional(),
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  location: z.string().trim().max(120).nullable().optional(),
  universityOrOrg: z.string().trim().max(160).nullable().optional(),
  headline: z.string().trim().max(200).nullable().optional(),
  bio: z.string().trim().max(1500).nullable().optional(),
  linkedinUrl: z
    .string()
    .trim()
    .url()
    .max(300)
    .nullable()
    .optional()
    .or(z.literal('')),
  preferredIndustries: z.array(z.string().trim().max(60)).max(10).optional(),
});

export const createCompanySchema = z.object({
  name: z.string().trim().min(2).max(160),
  officialWebsite: z.string().trim().url().max(300).optional().or(z.literal('')),
  businessEmailDomain: z.string().trim().max(120).optional(),
  industry: z.string().trim().min(2).max(100),
  location: z.string().trim().min(2).max(120),
  headquarters: z.string().trim().max(160).optional(),
  companySize: z.string().trim().max(80).optional(),
  description: z.string().trim().min(20).max(3000),
  registrationNumber: z.string().trim().max(100).optional(),
});

export const companyVerificationSchema = z.object({
  officialEmailUsed: z.string().trim().email(),
  domainProofNotes: z.string().trim().min(10).max(2000),
  registrationDocUrl: z.string().trim().url().optional().or(z.literal('')),
});

export const recruiterProfileSchema = z.object({
  companyId: z.string().uuid().optional().nullable(),
  fullName: z.string().trim().min(2).max(120),
  professionalEmail: z.string().trim().email(),
  position: z.string().trim().min(2).max(120),
  department: z.string().trim().max(120).optional(),
  linkedinUrl: z.string().trim().url().max(300).optional().or(z.literal('')),
  phone: z.string().trim().max(30).optional(),
  bio: z.string().trim().max(1200).optional(),
});

export const recruiterVerificationSchema = z.object({
  companyId: z.string().uuid().optional(),
  notes: z.string().trim().min(10).max(2000),
  workEmailVerified: z.boolean().optional(),
});

export const createOpportunitySchema = z.object({
  title: z.string().trim().min(4).max(180),
  companyId: z.string().uuid().optional().nullable(),
  companyName: z.string().trim().min(2).max(160),
  companyWebsite: z.string().trim().url().max(300).optional().or(z.literal('')),
  recruiterName: z.string().trim().max(120).optional(),
  recruiterEmail: z.string().trim().email().optional().or(z.literal('')),
  description: z.string().trim().min(30).max(8000),
  employmentType: z.enum([
    'FULL_TIME',
    'PART_TIME',
    'INTERNSHIP',
    'CAMPUS_PLACEMENT',
    'FREELANCE',
    'CONTRACT',
  ]),
  location: z.string().trim().min(2).max(160),
  isRemote: z.boolean().default(false),
  salaryOrStipend: z.string().trim().max(120).optional(),
  applicationUrl: z.string().trim().url().max(400).optional().or(z.literal('')),
  advertisementSource: z.string().trim().min(2).max(160),
  requiredDocuments: z.string().trim().max(500).optional(),
  asksRegistrationFee: z.boolean().default(false),
  registrationFeeAmount: z.string().trim().max(120).optional(),
  contactDetails: z.string().trim().max(300).optional(),
});

export const createFraudReportSchema = z.object({
  category: z.enum([
    'FAKE_INTERNSHIP',
    'FAKE_JOB_ADVERTISEMENT',
    'REGISTRATION_FEE_SCAM',
    'TRAINING_FEE_SCAM',
    'IMPERSONATED_COMPANY',
    'FAKE_HR_RECRUITER',
    'SUSPICIOUS_INTERVIEW_INVITATION',
    'SENSITIVE_INFO_REQUEST',
    'FAKE_OFFER_LETTER',
    'MISLEADING_SALARY',
    'OTHER_RECRUITMENT_FRAUD',
  ]),
  companyId: z.string().uuid().optional().nullable(),
  recruiterId: z.string().uuid().optional().nullable(),
  opportunityId: z.string().uuid().optional().nullable(),
  companyNameReported: z.string().trim().min(2).max(160),
  recruiterDetailsReported: z.string().trim().max(300).optional(),
  advertisementUrl: z.string().trim().max(400).optional(),
  description: z.string().trim().min(25).max(5000),
  incidentDate: z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
    message: 'Invalid incident date',
  }),
});

export const reportCommentSchema = z.object({
  content: z.string().trim().min(3).max(2000),
  visibility: z.enum(['INTERNAL_ADMIN', 'REPORTER_AND_ADMIN', 'PUBLIC_MODERATED']).optional(),
  isAppealNote: z.boolean().optional(),
});

export const adminUpdateReportStatusSchema = z.object({
  status: z.enum([
    'SUBMITTED',
    'UNDER_REVIEW',
    'ADDITIONAL_INFO_REQUIRED',
    'INVESTIGATING',
    'CONFIRMED_VIOLATION',
    'UNSUBSTANTIATED',
    'RESOLVED',
    'REJECTED',
  ]),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
  resolutionSummary: z.string().trim().max(2000).optional(),
  moderationNotes: z.string().trim().max(2000).optional(),
  isPublicSummaryApproved: z.boolean().optional(),
  escalate: z.boolean().optional(),
});

export const adminVerificationDecisionSchema = z.object({
  type: z.enum(['company', 'recruiter']),
  status: z.enum(['VERIFIED', 'REJECTED', 'SUSPENDED', 'REVERIFICATION_REQUIRED']),
  reviewerNotes: z.string().trim().min(5).max(2000),
  rejectionReason: z.string().trim().max(1000).optional(),
});

export const adminOpportunityModerationSchema = z.object({
  moderationStatus: z.enum(['UNDER_REVIEW', 'APPROVED', 'FLAGGED', 'REJECTED', 'ARCHIVED']),
  moderationNotes: z.string().trim().min(3).max(2000),
});

export const createWarningSchema = z.object({
  title: z.string().trim().min(8).max(200),
  summary: z.string().trim().min(20).max(2500),
  warningType: z.string().trim().min(3).max(100),
  severity: z.enum(['ADVISORY', 'CAUTION', 'HIGH_ALERT']),
  companyId: z.string().uuid().optional().nullable(),
  recruiterId: z.string().uuid().optional().nullable(),
  opportunityId: z.string().uuid().optional().nullable(),
  sourceReportId: z.string().uuid().optional().nullable(),
  evidenceSummary: z.string().trim().min(15).max(2000),
});

export const updateWarningSchema = z.object({
  status: z.enum(['ACTIVE', 'APPEALED', 'RESOLVED', 'RETRACTED']),
  summary: z.string().trim().min(20).max(2500).optional(),
  evidenceSummary: z.string().trim().min(15).max(2000).optional(),
});

export const updateFraudRuleSchema = z.object({
  weight: z.number().int().min(0).max(100).optional(),
  severity: z.enum(['LOW_RISK', 'MODERATE_RISK', 'HIGH_RISK', 'CRITICAL_RISK']).optional(),
  isActive: z.boolean().optional(),
  patternOrKeywords: z.array(z.string().trim().min(1).max(120)).optional(),
});
