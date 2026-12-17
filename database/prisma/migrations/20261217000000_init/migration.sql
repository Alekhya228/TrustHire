-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('JOB_SEEKER', 'RECRUITER', 'ADMIN', 'SUPER_ADMIN');

-- CreateEnum
CREATE TYPE "AccountStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'DEACTIVATED');

-- CreateEnum
CREATE TYPE "VerificationStatus" AS ENUM ('NOT_VERIFIED', 'VERIFICATION_PENDING', 'VERIFIED', 'REJECTED', 'SUSPENDED', 'REVERIFICATION_REQUIRED');

-- CreateEnum
CREATE TYPE "EmploymentType" AS ENUM ('FULL_TIME', 'PART_TIME', 'INTERNSHIP', 'CAMPUS_PLACEMENT', 'FREELANCE', 'CONTRACT');

-- CreateEnum
CREATE TYPE "ModerationStatus" AS ENUM ('PENDING_REVIEW', 'UNDER_REVIEW', 'APPROVED', 'FLAGGED', 'REJECTED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "RiskCategory" AS ENUM ('LOW_RISK', 'MODERATE_RISK', 'HIGH_RISK', 'CRITICAL_RISK');

-- CreateEnum
CREATE TYPE "FraudReportCategory" AS ENUM ('FAKE_INTERNSHIP', 'FAKE_JOB_ADVERTISEMENT', 'REGISTRATION_FEE_SCAM', 'TRAINING_FEE_SCAM', 'IMPERSONATED_COMPANY', 'FAKE_HR_RECRUITER', 'SUSPICIOUS_INTERVIEW_INVITATION', 'SENSITIVE_INFO_REQUEST', 'FAKE_OFFER_LETTER', 'MISLEADING_SALARY', 'OTHER_RECRUITMENT_FRAUD');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('SUBMITTED', 'UNDER_REVIEW', 'ADDITIONAL_INFO_REQUIRED', 'INVESTIGATING', 'CONFIRMED_VIOLATION', 'UNSUBSTANTIATED', 'RESOLVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ReportPriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "EvidenceType" AS ENUM ('SCREENSHOT', 'EMAIL_EVIDENCE', 'OFFER_LETTER', 'PAYMENT_RECEIPT', 'OTHER');

-- CreateEnum
CREATE TYPE "CommentVisibility" AS ENUM ('INTERNAL_ADMIN', 'REPORTER_AND_ADMIN', 'PUBLIC_MODERATED');

-- CreateEnum
CREATE TYPE "WarningSeverity" AS ENUM ('ADVISORY', 'CAUTION', 'HIGH_ALERT');

-- CreateEnum
CREATE TYPE "WarningStatus" AS ENUM ('ACTIVE', 'APPEALED', 'RESOLVED', 'RETRACTED');

-- CreateEnum
CREATE TYPE "NotificationType" AS ENUM ('REGISTRATION_SUCCESS', 'VERIFICATION_SUBMITTED', 'VERIFICATION_UPDATED', 'REPORT_SUBMITTED', 'REPORT_STATUS_UPDATED', 'ADDITIONAL_EVIDENCE_REQUESTED', 'LISTING_MODERATION_UPDATED', 'SECURITY_ALERT');

-- CreateEnum
CREATE TYPE "AdminActionType" AS ENUM ('APPROVE_COMPANY_VERIFICATION', 'REJECT_COMPANY_VERIFICATION', 'SUSPEND_COMPANY', 'REQUEST_COMPANY_REVERIFICATION', 'APPROVE_RECRUITER_VERIFICATION', 'REJECT_RECRUITER_VERIFICATION', 'APPROVE_OPPORTUNITY', 'FLAG_OPPORTUNITY', 'REJECT_OPPORTUNITY', 'UPDATE_REPORT_STATUS', 'ESCALATE_REPORT', 'ISSUE_PUBLIC_WARNING', 'UPDATE_WARNING', 'SUSPEND_USER', 'REACTIVATE_USER', 'UPDATE_USER_ROLE', 'UPDATE_FRAUD_RULE', 'UPDATE_PLATFORM_SETTING');

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "firebaseUid" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'JOB_SEEKER',
    "accountStatus" "AccountStatus" NOT NULL DEFAULT 'ACTIVE',
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "lastLoginAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_profiles" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "phone" TEXT,
    "location" TEXT,
    "universityOrOrg" TEXT,
    "headline" TEXT,
    "bio" TEXT,
    "linkedinUrl" TEXT,
    "avatarUrl" TEXT,
    "preferredIndustries" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "companies" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "officialWebsite" TEXT,
    "businessEmailDomain" TEXT,
    "industry" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "headquarters" TEXT,
    "companySize" TEXT,
    "description" TEXT NOT NULL,
    "registrationNumber" TEXT,
    "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'NOT_VERIFIED',
    "lastVerifiedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "companies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "company_verifications" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "submittedByUserId" TEXT NOT NULL,
    "status" "VerificationStatus" NOT NULL DEFAULT 'VERIFICATION_PENDING',
    "registrationDocUrl" TEXT,
    "registrationDocKey" TEXT,
    "domainProofNotes" TEXT,
    "officialEmailUsed" TEXT NOT NULL,
    "reviewerId" TEXT,
    "reviewerNotes" TEXT,
    "rejectionReason" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "company_verifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recruiter_profiles" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "companyId" TEXT,
    "fullName" TEXT NOT NULL,
    "professionalEmail" TEXT NOT NULL,
    "position" TEXT NOT NULL,
    "department" TEXT,
    "linkedinUrl" TEXT,
    "phone" TEXT,
    "bio" TEXT,
    "identityVerificationStatus" "VerificationStatus" NOT NULL DEFAULT 'NOT_VERIFIED',
    "companyAssociationStatus" "VerificationStatus" NOT NULL DEFAULT 'NOT_VERIFIED',
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "recruiter_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "recruiter_verifications" (
    "id" TEXT NOT NULL,
    "recruiterId" TEXT NOT NULL,
    "companyId" TEXT,
    "status" "VerificationStatus" NOT NULL DEFAULT 'VERIFICATION_PENDING',
    "employmentProofUrl" TEXT,
    "employmentProofKey" TEXT,
    "identityDocUrl" TEXT,
    "identityDocKey" TEXT,
    "workEmailVerified" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "reviewerId" TEXT,
    "reviewerNotes" TEXT,
    "rejectionReason" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "recruiter_verifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_opportunities" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "companyId" TEXT,
    "submittedByUserId" TEXT NOT NULL,
    "recruiterId" TEXT,
    "companyNameSnapshot" TEXT NOT NULL,
    "companyWebsiteSnapshot" TEXT,
    "recruiterNameSnapshot" TEXT,
    "recruiterEmailSnapshot" TEXT,
    "description" TEXT NOT NULL,
    "employmentType" "EmploymentType" NOT NULL,
    "location" TEXT NOT NULL,
    "isRemote" BOOLEAN NOT NULL DEFAULT false,
    "salaryOrStipend" TEXT,
    "applicationUrl" TEXT,
    "advertisementSource" TEXT NOT NULL,
    "requiredDocuments" TEXT,
    "asksRegistrationFee" BOOLEAN NOT NULL DEFAULT false,
    "registrationFeeAmount" TEXT,
    "contactDetails" TEXT,
    "moderationStatus" "ModerationStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "moderationNotes" TEXT,
    "duplicateHash" TEXT NOT NULL,
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "lastReviewedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "job_opportunities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "opportunity_risk_assessments" (
    "id" TEXT NOT NULL,
    "opportunityId" TEXT NOT NULL,
    "riskScore" INTEGER NOT NULL,
    "riskCategory" "RiskCategory" NOT NULL,
    "indicators" JSONB NOT NULL,
    "explanations" JSONB NOT NULL,
    "suggestedNextSteps" JSONB NOT NULL,
    "engineVersion" TEXT NOT NULL DEFAULT 'rule-engine-v1',
    "assessmentType" TEXT NOT NULL DEFAULT 'RULE_BASED_PRELIMINARY',
    "disclaimer" TEXT NOT NULL,
    "assessedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "opportunity_risk_assessments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fraud_reports" (
    "id" TEXT NOT NULL,
    "reportCode" TEXT NOT NULL,
    "reporterId" TEXT NOT NULL,
    "companyId" TEXT,
    "recruiterId" TEXT,
    "opportunityId" TEXT,
    "category" "FraudReportCategory" NOT NULL,
    "companyNameReported" TEXT NOT NULL,
    "recruiterDetailsReported" TEXT,
    "advertisementUrl" TEXT,
    "description" TEXT NOT NULL,
    "incidentDate" TIMESTAMP(3) NOT NULL,
    "status" "ReportStatus" NOT NULL DEFAULT 'SUBMITTED',
    "priority" "ReportPriority" NOT NULL DEFAULT 'MEDIUM',
    "duplicateHash" TEXT,
    "duplicateOfReportId" TEXT,
    "assignedAdminId" TEXT,
    "resolutionSummary" TEXT,
    "isPublicSummaryApproved" BOOLEAN NOT NULL DEFAULT false,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fraud_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_evidence" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "uploadedByUserId" TEXT NOT NULL,
    "evidenceType" "EvidenceType" NOT NULL,
    "originalFileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "fileSizeBytes" INTEGER NOT NULL,
    "storageProvider" TEXT NOT NULL DEFAULT 'LOCAL_PRIVATE',
    "storageKey" TEXT NOT NULL,
    "secureUrl" TEXT,
    "sha256Hash" TEXT NOT NULL,
    "isSensitive" BOOLEAN NOT NULL DEFAULT true,
    "accessRestricted" BOOLEAN NOT NULL DEFAULT true,
    "reviewNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_evidence_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_comments" (
    "id" TEXT NOT NULL,
    "reportId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "visibility" "CommentVisibility" NOT NULL DEFAULT 'REPORTER_AND_ADMIN',
    "content" TEXT NOT NULL,
    "isAppealNote" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "report_comments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saved_opportunities" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "opportunityId" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_opportunities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "community_warnings" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "warningType" TEXT NOT NULL,
    "severity" "WarningSeverity" NOT NULL DEFAULT 'CAUTION',
    "companyId" TEXT,
    "recruiterId" TEXT,
    "opportunityId" TEXT,
    "sourceReportId" TEXT,
    "issuedByAdminId" TEXT NOT NULL,
    "evidenceSummary" TEXT NOT NULL,
    "status" "WarningStatus" NOT NULL DEFAULT 'ACTIVE',
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "community_warnings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "type" "NotificationType" NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "linkUrl" TEXT,
    "metadata" JSONB,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_actions" (
    "id" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "actionType" "AdminActionType" NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "previousState" JSONB,
    "newState" JSONB,
    "notes" TEXT,
    "evidenceReviewed" BOOLEAN NOT NULL DEFAULT false,
    "reportId" TEXT,
    "companyVerificationId" TEXT,
    "recruiterVerificationId" TEXT,
    "warningId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_actions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "actorUserId" TEXT,
    "actorRole" TEXT,
    "action" TEXT NOT NULL,
    "resourceType" TEXT NOT NULL,
    "resourceId" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "requestId" TEXT,
    "statusCode" INTEGER,
    "details" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fraud_rules" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "patternOrKeywords" JSONB NOT NULL,
    "weight" INTEGER NOT NULL,
    "severity" "RiskCategory" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "updatedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fraud_rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_settings" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "description" TEXT NOT NULL,
    "updatedById" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platform_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_firebaseUid_key" ON "users"("firebaseUid");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE INDEX "users_accountStatus_idx" ON "users"("accountStatus");

-- CreateIndex
CREATE INDEX "users_deletedAt_idx" ON "users"("deletedAt");

-- CreateIndex
CREATE UNIQUE INDEX "user_profiles_userId_key" ON "user_profiles"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "companies_slug_key" ON "companies"("slug");

-- CreateIndex
CREATE INDEX "companies_name_idx" ON "companies"("name");

-- CreateIndex
CREATE INDEX "companies_businessEmailDomain_idx" ON "companies"("businessEmailDomain");

-- CreateIndex
CREATE INDEX "companies_industry_idx" ON "companies"("industry");

-- CreateIndex
CREATE INDEX "companies_location_idx" ON "companies"("location");

-- CreateIndex
CREATE INDEX "companies_verificationStatus_idx" ON "companies"("verificationStatus");

-- CreateIndex
CREATE INDEX "companies_deletedAt_idx" ON "companies"("deletedAt");

-- CreateIndex
CREATE INDEX "company_verifications_companyId_idx" ON "company_verifications"("companyId");

-- CreateIndex
CREATE INDEX "company_verifications_status_idx" ON "company_verifications"("status");

-- CreateIndex
CREATE INDEX "company_verifications_createdAt_idx" ON "company_verifications"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "recruiter_profiles_userId_key" ON "recruiter_profiles"("userId");

-- CreateIndex
CREATE INDEX "recruiter_profiles_companyId_idx" ON "recruiter_profiles"("companyId");

-- CreateIndex
CREATE INDEX "recruiter_profiles_professionalEmail_idx" ON "recruiter_profiles"("professionalEmail");

-- CreateIndex
CREATE INDEX "recruiter_profiles_identityVerificationStatus_idx" ON "recruiter_profiles"("identityVerificationStatus");

-- CreateIndex
CREATE INDEX "recruiter_profiles_companyAssociationStatus_idx" ON "recruiter_profiles"("companyAssociationStatus");

-- CreateIndex
CREATE INDEX "recruiter_profiles_deletedAt_idx" ON "recruiter_profiles"("deletedAt");

-- CreateIndex
CREATE INDEX "recruiter_verifications_recruiterId_idx" ON "recruiter_verifications"("recruiterId");

-- CreateIndex
CREATE INDEX "recruiter_verifications_companyId_idx" ON "recruiter_verifications"("companyId");

-- CreateIndex
CREATE INDEX "recruiter_verifications_status_idx" ON "recruiter_verifications"("status");

-- CreateIndex
CREATE UNIQUE INDEX "job_opportunities_slug_key" ON "job_opportunities"("slug");

-- CreateIndex
CREATE INDEX "job_opportunities_title_idx" ON "job_opportunities"("title");

-- CreateIndex
CREATE INDEX "job_opportunities_companyNameSnapshot_idx" ON "job_opportunities"("companyNameSnapshot");

-- CreateIndex
CREATE INDEX "job_opportunities_recruiterEmailSnapshot_idx" ON "job_opportunities"("recruiterEmailSnapshot");

-- CreateIndex
CREATE INDEX "job_opportunities_companyId_idx" ON "job_opportunities"("companyId");

-- CreateIndex
CREATE INDEX "job_opportunities_recruiterId_idx" ON "job_opportunities"("recruiterId");

-- CreateIndex
CREATE INDEX "job_opportunities_employmentType_idx" ON "job_opportunities"("employmentType");

-- CreateIndex
CREATE INDEX "job_opportunities_moderationStatus_idx" ON "job_opportunities"("moderationStatus");

-- CreateIndex
CREATE INDEX "job_opportunities_duplicateHash_idx" ON "job_opportunities"("duplicateHash");

-- CreateIndex
CREATE INDEX "job_opportunities_deletedAt_idx" ON "job_opportunities"("deletedAt");

-- CreateIndex
CREATE INDEX "opportunity_risk_assessments_opportunityId_idx" ON "opportunity_risk_assessments"("opportunityId");

-- CreateIndex
CREATE INDEX "opportunity_risk_assessments_riskCategory_idx" ON "opportunity_risk_assessments"("riskCategory");

-- CreateIndex
CREATE INDEX "opportunity_risk_assessments_assessedAt_idx" ON "opportunity_risk_assessments"("assessedAt");

-- CreateIndex
CREATE UNIQUE INDEX "fraud_reports_reportCode_key" ON "fraud_reports"("reportCode");

-- CreateIndex
CREATE INDEX "fraud_reports_reporterId_idx" ON "fraud_reports"("reporterId");

-- CreateIndex
CREATE INDEX "fraud_reports_companyId_idx" ON "fraud_reports"("companyId");

-- CreateIndex
CREATE INDEX "fraud_reports_recruiterId_idx" ON "fraud_reports"("recruiterId");

-- CreateIndex
CREATE INDEX "fraud_reports_opportunityId_idx" ON "fraud_reports"("opportunityId");

-- CreateIndex
CREATE INDEX "fraud_reports_category_idx" ON "fraud_reports"("category");

-- CreateIndex
CREATE INDEX "fraud_reports_status_idx" ON "fraud_reports"("status");

-- CreateIndex
CREATE INDEX "fraud_reports_duplicateHash_idx" ON "fraud_reports"("duplicateHash");

-- CreateIndex
CREATE INDEX "fraud_reports_createdAt_idx" ON "fraud_reports"("createdAt");

-- CreateIndex
CREATE INDEX "fraud_reports_deletedAt_idx" ON "fraud_reports"("deletedAt");

-- CreateIndex
CREATE INDEX "report_evidence_reportId_idx" ON "report_evidence"("reportId");

-- CreateIndex
CREATE INDEX "report_evidence_uploadedByUserId_idx" ON "report_evidence"("uploadedByUserId");

-- CreateIndex
CREATE INDEX "report_evidence_sha256Hash_idx" ON "report_evidence"("sha256Hash");

-- CreateIndex
CREATE INDEX "report_comments_reportId_idx" ON "report_comments"("reportId");

-- CreateIndex
CREATE INDEX "report_comments_visibility_idx" ON "report_comments"("visibility");

-- CreateIndex
CREATE INDEX "report_comments_createdAt_idx" ON "report_comments"("createdAt");

-- CreateIndex
CREATE INDEX "saved_opportunities_userId_idx" ON "saved_opportunities"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "saved_opportunities_userId_opportunityId_key" ON "saved_opportunities"("userId", "opportunityId");

-- CreateIndex
CREATE UNIQUE INDEX "community_warnings_slug_key" ON "community_warnings"("slug");

-- CreateIndex
CREATE INDEX "community_warnings_status_idx" ON "community_warnings"("status");

-- CreateIndex
CREATE INDEX "community_warnings_severity_idx" ON "community_warnings"("severity");

-- CreateIndex
CREATE INDEX "community_warnings_companyId_idx" ON "community_warnings"("companyId");

-- CreateIndex
CREATE INDEX "community_warnings_publishedAt_idx" ON "community_warnings"("publishedAt");

-- CreateIndex
CREATE INDEX "notifications_userId_isRead_idx" ON "notifications"("userId", "isRead");

-- CreateIndex
CREATE INDEX "notifications_createdAt_idx" ON "notifications"("createdAt");

-- CreateIndex
CREATE INDEX "admin_actions_adminId_idx" ON "admin_actions"("adminId");

-- CreateIndex
CREATE INDEX "admin_actions_targetType_targetId_idx" ON "admin_actions"("targetType", "targetId");

-- CreateIndex
CREATE INDEX "admin_actions_createdAt_idx" ON "admin_actions"("createdAt");

-- CreateIndex
CREATE INDEX "audit_logs_actorUserId_idx" ON "audit_logs"("actorUserId");

-- CreateIndex
CREATE INDEX "audit_logs_resourceType_idx" ON "audit_logs"("resourceType");

-- CreateIndex
CREATE INDEX "audit_logs_action_idx" ON "audit_logs"("action");

-- CreateIndex
CREATE INDEX "audit_logs_createdAt_idx" ON "audit_logs"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "fraud_rules_code_key" ON "fraud_rules"("code");

-- CreateIndex
CREATE INDEX "fraud_rules_isActive_idx" ON "fraud_rules"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "platform_settings_key_key" ON "platform_settings"("key");

-- AddForeignKey
ALTER TABLE "user_profiles" ADD CONSTRAINT "user_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_verifications" ADD CONSTRAINT "company_verifications_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_verifications" ADD CONSTRAINT "company_verifications_submittedByUserId_fkey" FOREIGN KEY ("submittedByUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "company_verifications" ADD CONSTRAINT "company_verifications_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recruiter_profiles" ADD CONSTRAINT "recruiter_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recruiter_profiles" ADD CONSTRAINT "recruiter_profiles_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recruiter_verifications" ADD CONSTRAINT "recruiter_verifications_recruiterId_fkey" FOREIGN KEY ("recruiterId") REFERENCES "recruiter_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recruiter_verifications" ADD CONSTRAINT "recruiter_verifications_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "recruiter_verifications" ADD CONSTRAINT "recruiter_verifications_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_opportunities" ADD CONSTRAINT "job_opportunities_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_opportunities" ADD CONSTRAINT "job_opportunities_submittedByUserId_fkey" FOREIGN KEY ("submittedByUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_opportunities" ADD CONSTRAINT "job_opportunities_recruiterId_fkey" FOREIGN KEY ("recruiterId") REFERENCES "recruiter_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "opportunity_risk_assessments" ADD CONSTRAINT "opportunity_risk_assessments_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "job_opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fraud_reports" ADD CONSTRAINT "fraud_reports_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fraud_reports" ADD CONSTRAINT "fraud_reports_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fraud_reports" ADD CONSTRAINT "fraud_reports_recruiterId_fkey" FOREIGN KEY ("recruiterId") REFERENCES "recruiter_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fraud_reports" ADD CONSTRAINT "fraud_reports_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "job_opportunities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fraud_reports" ADD CONSTRAINT "fraud_reports_assignedAdminId_fkey" FOREIGN KEY ("assignedAdminId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fraud_reports" ADD CONSTRAINT "fraud_reports_duplicateOfReportId_fkey" FOREIGN KEY ("duplicateOfReportId") REFERENCES "fraud_reports"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_evidence" ADD CONSTRAINT "report_evidence_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "fraud_reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_evidence" ADD CONSTRAINT "report_evidence_uploadedByUserId_fkey" FOREIGN KEY ("uploadedByUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_comments" ADD CONSTRAINT "report_comments_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "fraud_reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_comments" ADD CONSTRAINT "report_comments_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_opportunities" ADD CONSTRAINT "saved_opportunities_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_opportunities" ADD CONSTRAINT "saved_opportunities_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "job_opportunities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "community_warnings" ADD CONSTRAINT "community_warnings_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "companies"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "community_warnings" ADD CONSTRAINT "community_warnings_recruiterId_fkey" FOREIGN KEY ("recruiterId") REFERENCES "recruiter_profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "community_warnings" ADD CONSTRAINT "community_warnings_opportunityId_fkey" FOREIGN KEY ("opportunityId") REFERENCES "job_opportunities"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "community_warnings" ADD CONSTRAINT "community_warnings_sourceReportId_fkey" FOREIGN KEY ("sourceReportId") REFERENCES "fraud_reports"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "community_warnings" ADD CONSTRAINT "community_warnings_issuedByAdminId_fkey" FOREIGN KEY ("issuedByAdminId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_actions" ADD CONSTRAINT "admin_actions_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_actions" ADD CONSTRAINT "admin_actions_reportId_fkey" FOREIGN KEY ("reportId") REFERENCES "fraud_reports"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_actions" ADD CONSTRAINT "admin_actions_companyVerificationId_fkey" FOREIGN KEY ("companyVerificationId") REFERENCES "company_verifications"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_actions" ADD CONSTRAINT "admin_actions_recruiterVerificationId_fkey" FOREIGN KEY ("recruiterVerificationId") REFERENCES "recruiter_verifications"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_actions" ADD CONSTRAINT "admin_actions_warningId_fkey" FOREIGN KEY ("warningId") REFERENCES "community_warnings"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fraud_rules" ADD CONSTRAINT "fraud_rules_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_settings" ADD CONSTRAINT "platform_settings_updatedById_fkey" FOREIGN KEY ("updatedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

