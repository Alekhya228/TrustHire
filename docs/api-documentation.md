# TrustHire — REST API Documentation

Base URL: `/api` (Interactive Swagger UI served at `/api/docs`, OpenAPI JSON at `/api/docs.json`)

## Standard Response Envelope

Success:
```json
{
  "success": true,
  "data": {},
  "meta": { "page": 1, "limit": 20, "total": 100 }
}
```

Error:
```json
{
  "success": false,
  "error": {
    "code": "FORBIDDEN",
    "message": "Human-readable error message",
    "details": []
  }
}
```

## Endpoint Matrix

### Health & Public Stats
- `GET /api/health` — Database & service health check
- `GET /api/stats/public` — Live database metrics for landing page (verified companies, checked opportunities, moderated warnings, active reports resolved)
- `GET /api/warnings` — Publicly visible moderated community warnings (`status = ACTIVE`)

### Authentication & Onboarding
- `GET /api/auth/me` — Verify Firebase token, return current PostgreSQL user + profile + recruiter profile
- `POST /api/auth/sync` — Sync newly registered Firebase user into PostgreSQL (assigns `JOB_SEEKER` or `RECRUITER` only; never allows self-assignment of `ADMIN`/`SUPER_ADMIN`)
- `POST /api/auth/dev-token` — Local development boundary ONLY (`NODE_ENV !== 'production'` & `ENABLE_LOCAL_AUTH_MODE=true`)

### Users & Notifications
- `GET /api/users/profile` — Get authenticated user's profile & dashboard summary
- `PUT /api/users/profile` — Update user profile fields
- `GET /api/users/dashboard` — Personalized dashboard stats, recent activities, saved items, warnings
- `GET /api/notifications` — List notifications (`unreadOnly` filter)
- `PATCH /api/notifications/:id/read` — Mark single notification read
- `PATCH /api/notifications/read-all` — Mark all notifications read

### Companies & Verification
- `GET /api/companies` — Search & filter verified/directory companies (pagination, industry, location, verificationStatus, sort)
- `GET /api/companies/:id` — Company profile, verification history, verified recruiters, opportunities, active public warnings
- `POST /api/companies` — Create company record (Authenticated)
- `POST /api/companies/:id/verification` — Submit company verification documents & domain proof (Recruiter/Admin)

### Recruiters & Verification
- `GET /api/recruiters/me` — Authenticated recruiter profile & verification history
- `GET /api/recruiters/:id` — Public-safe recruiter credibility profile (redacts private docs)
- `POST /api/recruiters/profile` — Create/update recruiter profile & company affiliation
- `POST /api/recruiters/verification` — Submit recruiter identity + employment verification request

### Opportunities, Credibility & Risk Analysis
- `GET /api/opportunities` — Search opportunities across title, company, recruiter, URL, email domain
- `GET /api/opportunities/:id` — Opportunity details + 5-axis Credibility Panel + latest Risk Assessment + moderated warning count
- `POST /api/opportunities` — Submit new job/internship/campus/freelance opportunity (enters `PENDING_REVIEW`, runs duplicate detection & risk analysis)
- `POST /api/opportunities/:id/analyze` — Re-run explainable risk analysis on an opportunity
- `POST /api/opportunities/:id/save` — Toggle saved/bookmarked opportunity
- `GET /api/opportunities/saved/list` — List current user's saved opportunities

### Fraud Reporting & Private Evidence
- `POST /api/reports` — Submit fraud report (duplicate detection, generates unique `TR-YYYY-XXXX` code, rate-limited)
- `GET /api/reports/my` — List reports submitted by authenticated user
- `GET /api/reports/:id` — View report details (strictly restricted to reporter or `ADMIN`/`SUPER_ADMIN`)
- `POST /api/reports/:id/evidence` — Upload private evidence file (MIME + size validated, SHA-256 hashed, stored privately)
- `GET /api/reports/:id/evidence/:evidenceId/access` — Generate short-lived signed access / stream private evidence (reporter or `ADMIN`/`SUPER_ADMIN` only)
- `POST /api/reports/:id/comments` — Add follow-up info or appeal note (`REPORTER_AND_ADMIN` or `INTERNAL_ADMIN`)

### Admin & Super Admin Moderation
- `GET /api/admin/dashboard` — Aggregated metrics & time-series/category/risk charts
- `GET /api/admin/reports` — Filterable moderation queue
- `PATCH /api/admin/reports/:id/status` — Update report status, moderation notes, escalate, or issue warning
- `GET /api/admin/verifications` — Pending & historical company + recruiter verification requests
- `PATCH /api/admin/verifications/:id` — Approve, reject, suspend, or request reverification (`?type=company|recruiter`)
- `GET /api/admin/opportunities` — Opportunity moderation queue
- `PATCH /api/admin/opportunities/:id/moderation` — Approve, flag, or reject listing
- `POST /api/admin/warnings` — Issue public community warning backed by evidence
- `PATCH /api/admin/warnings/:id` — Update/retract/resolve warning (supports appeals)
- `GET /api/admin/users` — List & search users
- `PATCH /api/admin/users/:id/status` — Suspend/reactivate user account
- `GET /api/admin/audit-logs` — Searchable `AuditLog` & `AdminAction` history
- `PATCH /api/admin/users/:id/role` — **SUPER_ADMIN only**: Promote/demote roles
- `GET /api/admin/rules` / `PUT /api/admin/rules/:id` — **SUPER_ADMIN only**: Configure fraud detection rules
- `GET /api/admin/settings` / `PUT /api/admin/settings/:key` — **SUPER_ADMIN only**: Platform moderation & retention policies
