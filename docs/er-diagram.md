# TrustHire — Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o| UserProfile : has
    User ||--o| RecruiterProfile : has
    User ||--o{ CompanyVerification : submits
    User ||--o{ JobOpportunity : submits
    User ||--o{ FraudReport : files
    User ||--o{ ReportEvidence : uploads
    User ||--o{ ReportComment : writes
    User ||--o{ SavedOpportunity : saves
    User ||--o{ Notification : receives
    User ||--o{ AdminAction : performs
    User ||--o{ AuditLog : generates

    Company ||--o{ CompanyVerification : undergoes
    Company ||--o{ RecruiterProfile : employs
    Company ||--o{ RecruiterVerification : confirms
    Company ||--o{ JobOpportunity : lists
    Company ||--o{ FraudReport : subject_of
    Company ||--o{ CommunityWarning : receives

    RecruiterProfile ||--o{ RecruiterVerification : undergoes
    RecruiterProfile ||--o{ JobOpportunity : posts
    RecruiterProfile ||--o{ FraudReport : subject_of
    RecruiterProfile ||--o{ CommunityWarning : receives

    JobOpportunity ||--o{ OpportunityRiskAssessment : evaluated_by
    JobOpportunity ||--o{ FraudReport : reported_in
    JobOpportunity ||--o{ SavedOpportunity : bookmarked_in
    JobOpportunity ||--o{ CommunityWarning : flagged_by

    FraudReport ||--o{ ReportEvidence : backed_by
    FraudReport ||--o{ ReportComment : discussed_in
    FraudReport ||--o{ CommunityWarning : triggers
    FraudReport ||--o{ AdminAction : moderated_via
    FraudReport ||--o{ FraudReport : duplicate_of
```

## Key Relationship Rules

1. **Identity Separation**: `User.firebaseUid` links to Firebase Auth; no password hashes are stored in PostgreSQL.
2. **Independent Verification Axes**:
   - `Company.verificationStatus` tracks organization identity.
   - `RecruiterProfile.identityVerificationStatus` and `RecruiterProfile.companyAssociationStatus` track recruiter identity and employer link separately.
   - `JobOpportunity.moderationStatus` tracks per-listing moderation.
   - `OpportunityRiskAssessment` stores automated preliminary risk scores and rule explanations.
3. **Private Evidence Protection**: `ReportEvidence` belongs to `FraudReport` and is restricted (`accessRestricted = true`, `isSensitive = true`) to the uploader and authorized `ADMIN`/`SUPER_ADMIN` reviewers.
4. **Immutable Auditability**: `AdminAction` and `AuditLog` preserve actor, role, resource, previous/new state, and timestamps.
