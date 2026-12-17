# TrustHire — Database Design

## 1. Engine & ORM

- **Database**: PostgreSQL
- **ORM**: Prisma (`database/prisma/schema.prisma`)
- **Primary Keys**: UUID (`@default(uuid())`) for non-enumerable identifiers, paired with human-readable unique codes (`FraudReport.reportCode` e.g. `TR-2026-0001`).
- **Soft Deletion**: Applied to `User`, `Company`, `RecruiterProfile`, `JobOpportunity`, and `FraudReport` via `deletedAt` timestamps so audit trails and historical moderation links remain intact.

## 2. Core Models (18 Tables)

| Model | Purpose | Key Constraints & Indexes |
|---|---|---|
| `User` | Core account & RBAC role | Unique `firebaseUid`, `email`; indexes on `role`, `accountStatus`, `deletedAt` |
| `UserProfile` | Extended seeker/user profile | Unique `userId`; cascade delete on user hard-purge |
| `Company` | Organization directory record | Unique `slug`; indexes on `name`, `businessEmailDomain`, `industry`, `location`, `verificationStatus` |
| `CompanyVerification` | Evidence-backed company verification request | Indexes on `companyId`, `status`, `createdAt` |
| `RecruiterProfile` | Recruiter identity & employer link | Unique `userId`; indexes on `companyId`, `professionalEmail`, `identityVerificationStatus`, `companyAssociationStatus` |
| `RecruiterVerification` | Evidence-backed recruiter verification request | Indexes on `recruiterId`, `companyId`, `status` |
| `JobOpportunity` | Submitted job/internship/placement listings | Unique `slug`; indexes on `companyId`, `moderationStatus`, `employmentType`, `duplicateHash`, `title` |
| `OpportunityRiskAssessment` | Rule-based risk score & explanations | Indexes on `opportunityId`, `riskCategory`, `assessedAt` |
| `FraudReport` | User-submitted fraud/scam report | Unique `reportCode`; indexes on `reporterId`, `status`, `category`, `companyId`, `createdAt` |
| `ReportEvidence` | Private uploaded screenshots/emails/offers | Indexes on `reportId`, `uploadedByUserId`, `sha256Hash` |
| `ReportComment` | Internal admin notes, reporter follow-ups, appeals | Indexes on `reportId`, `visibility`, `createdAt` |
| `SavedOpportunity` | User bookmarked opportunities | Unique `(userId, opportunityId)` |
| `CommunityWarning` | Moderated public scam/impersonation advisories | Unique `slug`; indexes on `status`, `severity`, `companyId`, `publishedAt` |
| `Notification` | In-app read/unread alerts | Indexes on `(userId, isRead)`, `createdAt` |
| `AdminAction` | Structured moderation decisions & notes | Indexes on `adminId`, `targetType`, `targetId`, `createdAt` |
| `AuditLog` | Security & API audit trail | Indexes on `actorUserId`, `resourceType`, `action`, `createdAt` |
| `FraudRule` | Super Admin configurable detection rules | Unique `code`; index on `isActive` |
| `PlatformSetting` | Super Admin policy & threshold config | Unique `key` |
