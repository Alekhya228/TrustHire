# TrustHire — Testing Strategy

## 1. Unit Tests (Backend - Vitest)
- Fraud detection rule engine (keywords, domain mismatch, salary heuristics, guardrails ensuring no single-signal fraud verdict).
- Credibility indicator builder (distinct 5-axis status mapping).
- Role-based authorization middleware (`JOB_SEEKER`, `RECRUITER`, `ADMIN`, `SUPER_ADMIN`, suspended users).
- Duplicate detection & file magic-byte / MIME validation helpers.

## 2. Integration Tests (Backend + PostgreSQL - Vitest + Supertest)
- Auth sync & RBAC role boundary enforcement (preventing `ADMIN` self-registration).
- Opportunity submission -> duplicate hash detection -> automated risk assessment persistence.
- Company & recruiter verification submission -> admin approval/rejection -> audit log creation.
- Fraud report submission -> private evidence upload -> unauthorized access rejection (`403`) -> admin review & public warning issuance.
- Super Admin fraud rule updates & audit log retrieval.

## 3. End-to-End Tests (Frontend + Backend + PostgreSQL - Playwright)
- Landing page live stats & opportunity search.
- Job Seeker registration/login, opportunity search, credibility panel inspection, saving, and fraud report submission.
- Recruiter registration, profile creation, company/recruiter verification request, and job submission.
- Admin login, verification approval, report investigation, public warning publication, and audit trail verification.
- Mobile viewport (`375x812`) navigation & horizontal overflow checks.
