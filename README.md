# TrustHire

**Tagline:** *Apply with Confidence. Verify Before You Trust.*

TrustHire is a centralized job and internship credibility verification platform built to protect students, graduates, and job seekers from fraudulent internships, fake recruitment agencies, registration-fee scams, impersonated recruiters, and misleading job offers.

> **Core Philosophy:** Trust and verification are the primary product. Job discovery is secondary. TrustHire separates Company Identity, Recruiter Affiliation, Listing Moderation, Automated Preliminary Risk Signals, and Community Reports into five independent indicators rather than collapsing them into a misleading single badge.

---

## Key Features

1. **5-Axis Transparent Credibility Panel** — Separately displays Company Identity, Recruiter Affiliation, Listing Review, Automated Risk (preliminary), and Community Reports, with a *"Why am I seeing these indicators?"* explanation.
2. **Explainable Rule-Based Fraud-Risk Engine** — Evaluates upfront fee keywords, OTP/banking credential requests, free webmail recruiter domains (`gmail.com`, etc.), company domain mismatches, shortened URLs, and sparse job descriptions with a `0–100` score and clear disclaimer (never falsely marketed as ML).
3. **Company & Recruiter Verification Workflows** — Evidence-backed verification pipelines with independent identity and company-association tracking.
4. **Confidential Fraud Reporting & Private Evidence Vault** — Unique report codes (`TR-YYYY-XXXX`), duplicate reporting detection, MIME + magic-byte validation, SHA-256 hashing, and RBAC-restricted evidence access via Cloudinary authenticated delivery (with a local private disk boundary when Cloudinary is unconfigured).
5. **Verified Company Directory & Community Warnings** — Searchable directory with pagination and filters, plus moderated public warnings protecting users and organizations against false accusations.
6. **Role-Based Admin & Super Admin Moderation Console** — Analytics charts, verification approvals, report escalation, public warning issuance, user suspension, Super Admin configurable fraud rules, and immutable audit logging.

---

## Technology Stack

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, Lucide Icons, Framer Motion, React Hook Form, Zod, Firebase Web SDK.
- **Backend:** Node.js, Express.js, TypeScript, Zod, Helmet, Express Rate Limit, Multer, Swagger/OpenAPI, Firebase Admin SDK, Cloudinary SDK.
- **Database:** PostgreSQL + Prisma ORM (18 normalized models, migrations, indexed search fields, soft deletes).
- **Testing:** Vitest + Supertest (unit & integration), Playwright (end-to-end desktop & mobile).

---

## System Architecture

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

For the full Entity-Relationship Diagram and detailed specifications, see:
- [`docs/architecture.md`](docs/architecture.md)
- [`docs/er-diagram.md`](docs/er-diagram.md)
- [`docs/database-design.md`](docs/database-design.md)
- [`docs/api-documentation.md`](docs/api-documentation.md)
- [`docs/security.md`](docs/security.md)
- [`docs/testing.md`](docs/testing.md)

---

## Local Setup & Installation

### 1. Prerequisites
- Node.js `v22+` and npm `10+`
- PostgreSQL `16+` (or use the included zero-install local PostgreSQL wire server in `database/`)

### 2. Install Dependencies
```bash
cd database && npm install && npx prisma generate --schema=./prisma/schema.prisma && npm run build
cd ../backend && npm install
cd ../frontend && npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `backend/.env`, `database/.env`, and `frontend/.env.local` and supply your values:
- `DATABASE_URL` — PostgreSQL connection string
- `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` — Firebase Admin SDK
- `NEXT_PUBLIC_FIREBASE_*` — Firebase Web SDK
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — Cloudinary private uploads

> **Integration Boundaries:** If Firebase or Cloudinary credentials are omitted in non-production environments, set `ENABLE_LOCAL_AUTH_MODE=true` (hard-disabled in `NODE_ENV=production`) and TrustHire activates its clearly-labeled Local Dev Auth Boundary and Local Private Disk Evidence Boundary (`backend/private-uploads/`) so all PostgreSQL and RBAC workflows remain testable without simulating production services.

### 4. Database Migrations & Seed
If running the bundled local PostgreSQL wire server:
```bash
cd database
npm run pg:local
```
In another terminal, apply migrations and seed sample roles/data:
```bash
cd database
npx prisma migrate deploy --schema=./prisma/schema.prisma
npm run seed
```

### 5. Run Development Servers
```bash
# Terminal 1: Express API (http://localhost:4000, Swagger at http://localhost:4000/api/docs)
cd backend && npm run dev

# Terminal 2: Next.js Frontend (http://localhost:3000)
cd frontend && npm run dev
```

---

## Testing Commands

```bash
# Backend Unit & PostgreSQL Integration Tests (Vitest + Supertest)
cd backend && npm test

# Frontend Production Build Check
cd frontend && npm run build

# End-to-End Tests (Playwright - requires backend on :4000 and frontend on :3000)
cd frontend && npm run test:e2e
```

---

## Production Deployment

1. **One-Click Render Blueprint (`render.yaml`)**:
   - Provisions `trusthire-db` (PostgreSQL), `trusthire-api` (Express API), and `trusthire-web` (Next.js App Router with built-in same-origin `/api/[...path]` proxy to eliminate CORS issues).
   - Runs `prisma migrate deploy` and idempotent `seed.ts` automatically on backend start.
   - Until Firebase keys are supplied, `ENABLE_EVALUATION_AUTH_BOUNDARY=true` enables the clearly-labeled evaluation auth boundary; adding `FIREBASE_*` credentials automatically disables the boundary and switches to Firebase Admin SDK token verification.
2. **PostgreSQL**: Provision managed PostgreSQL (Render, Neon, Supabase, RDS, or Railway) and set `DATABASE_URL`. Run `npx prisma migrate deploy --schema=./database/prisma/schema.prisma`.
3. **Firebase Authentication**: Enable Email/Password and Google providers in Firebase Console; add Service Account credentials to backend env and Web SDK config to frontend env.
4. **Cloudinary**: Set `CLOUDINARY_*` environment variables so uploaded evidence is stored with `type: authenticated` and served strictly via short-lived signed URLs after RBAC checks.
5. **Docker Compose**: Run `docker compose up --build` for full containerized PostgreSQL + Express + Next.js deployment.
