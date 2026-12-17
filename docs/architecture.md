# TrustHire — System Architecture

## 1. Architectural Philosophy

**Trust and verification are the primary product; job discovery is secondary.**
TrustHire separates identity verification, company association, listing moderation, automated risk assessment, and community fraud reports into distinct, transparent signals so users are never misled by a single composite badge.

## 2. High-Level Architecture

```mermaid
flowchart LR
  User["Browser / Mobile Client"] --> NextJS["Next.js App Router (Frontend)"]
  NextJS -->|"Firebase Client Auth (ID Token)"| Firebase["Firebase Authentication"]
  NextJS -->|"REST API + Bearer ID Token"| Express["Express.js REST API (Backend)"]
  Express -->|"Verify ID Token"| FirebaseAdmin["Firebase Admin SDK"]
  Express -->|"Prisma ORM"| Postgres[("PostgreSQL Database")]
  Express -->|"Private Authenticated Uploads"| Cloudinary["Cloudinary / Private Storage Boundary"]
  Express -->|"Rule Engine"| RiskEngine["Explainable Fraud Risk Engine"]
```

## 3. Monorepo Layout

- `frontend/`: Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui-styled primitives, Lucide icons, Framer Motion, React Hook Form + Zod.
- `backend/`: Node.js, Express.js, TypeScript, layered `routes -> middleware -> controllers -> services -> repositories` architecture, Swagger/OpenAPI docs, Jest/Vitest & Supertest suite.
- `database/`: Prisma schema, SQL migrations, seed script, and local PostgreSQL wire-protocol dev runner (`@electric-sql/pglite-socket`) for zero-install local PostgreSQL testing.
- `docs/`: Architecture, database design, ER diagram, API contract, security, and testing documentation.

## 4. Authentication & RBAC Boundary

1. **Identity Provider**: Firebase Authentication manages passwords, Google OAuth, password reset, and email verification. Passwords are never stored in PostgreSQL.
2. **Backend Verification**: Every protected Express route requires an `Authorization: Bearer <token>` header verified by `firebase-admin` (`verifyIdToken`).
3. **Role Authority**: Roles (`JOB_SEEKER`, `RECRUITER`, `ADMIN`, `SUPER_ADMIN`) live exclusively in PostgreSQL (`users.role`), never in browser `localStorage` or client-supplied headers.
4. **Local Development Boundary**: When `FIREBASE_PROJECT_ID`/`FIREBASE_PRIVATE_KEY` are absent in non-production environments and `ENABLE_LOCAL_AUTH_MODE=true` is explicitly configured, a clearly labeled local development token issuer/verifier (`HS256` signed session token + passwordless dev boundary) lets QA test real database-backed RBAC workflows without simulating a production Firebase connection. It is hard-disabled whenever `NODE_ENV === 'production'`.

## 5. Explainable Fraud Risk Engine

- Modular `RiskAnalyzer` pipeline under `backend/src/modules/risk-engine/`.
- **Rule-based initial implementation** (explicitly labeled as rule-based, never falsely marketed as ML):
  - Evaluates suspicious fee/OTP/guaranteed-placement keywords, domain mismatches, free webmail recruiter addresses claiming enterprise brands, unrealistic salary heuristics, suspicious URL patterns, and sparse job descriptions.
  - Produces a `0-100` score, category (`LOW_RISK`, `MODERATE_RISK`, `HIGH_RISK`, `CRITICAL_RISK`), per-indicator explanations, and recommended user actions.
  - Reads active rule weights and patterns from PostgreSQL (`fraud_rules`) so `SUPER_ADMIN` can tune rules without redeploying.
  - **Guardrail**: Never automatically declares a company or recruiter fraudulent solely from a single keyword or domain mismatch; outputs a preliminary assessment disclaimer.

## 6. Design System Tokens

- **Primary**: Midnight Navy `#14213D`, Royal Blue `#3157D5`, Trust Blue `#4776E6`
- **Secondary**: Soft Lavender `#EEF0FF`, Pale Blue `#EAF2FF`, Light Background `#F7F9FC`, White `#FFFFFF`
- **Status**: Verified `#16A36A`, Under Review `#E9A23B`, Suspicious `#E47732`, Reported `#DC4C64`, Neutral `#64748B`
- **Typography**: Inter (`400`, `500`, `600`, `700`) with strict spacing, accessible contrast, skeleton states, and Lucide icons (no emojis as UI icons).
