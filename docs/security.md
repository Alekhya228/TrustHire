# TrustHire — Security, Privacy & Compliance Architecture

## 1. Authentication & Authorization

- **Firebase ID Token Verification**: Backend uses `firebase-admin` to verify JWT signatures, expiration, audience, and issuer.
- **Role-Based Access Control (RBAC)**:
  - `JOB_SEEKER`, `RECRUITER`, `ADMIN`, `SUPER_ADMIN` enforced via Express middleware (`requireAuth`, `requireRole(...)`).
  - Privilege escalation guard: `/api/auth/sync` rejects any attempt to self-assign `ADMIN` or `SUPER_ADMIN`.
  - Suspended accounts (`accountStatus !== 'ACTIVE'`) are blocked at token verification middleware.

## 2. Sensitive Evidence & File Upload Security

- **Untrusted Input Handling**: Uploaded files, URLs, and job descriptions are never executed or fetched automatically by the backend.
- **Strict Upload Validation**:
  - Allowed MIME types: `image/png`, `image/jpeg`, `image/webp`, `application/pdf`.
  - Magic-byte signature inspection (not trusting file extensions alone).
  - Configurable max file size (default 5 MB).
  - SHA-256 content hash recorded for integrity and duplicate evidence detection.
- **Private Storage**:
  - In Cloudinary: uploaded with `type: 'authenticated'` / `access_mode: 'authenticated'` so no public CDN URL exposes private screenshots, emails, or offer letters.
  - Access requires authenticated ownership (`report.reporterId === user.id`) or `ADMIN` / `SUPER_ADMIN` role, logged in `AuditLog`.
- **Sensitive Data Redaction**:
  - Public API responses strip private reporter emails, phone numbers, and unmoderated allegations.

## 3. Web & API Hardening

- `helmet` security headers, strict CORS allowlist, `express-rate-limit` on auth, report submission, and upload endpoints.
- Prisma parameterized queries eliminate SQL injection.
- Zod strict schema validation rejects unexpected payloads; React auto-escaping + server sanitization protect against XSS.
- Global error handler strips stack traces in production.

## 4. Indian DPDP Act Alignment & Policy Pages

TrustHire publishes accessible policy pages (`/legal/privacy`, `/legal/terms`, `/legal/community-reporting`, `/legal/evidence-retention`) designed around Indian Digital Personal Data Protection (DPDP) principles (purpose limitation, data minimization, consent notice, redaction of third-party PII, retention timelines, and grievance redressal contact) without claiming formal legal certification.
