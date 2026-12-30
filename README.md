# EDMO 360 Campaign Planner — Connected University

A web app for **Connected University** where a marketing user turns an event brief into approved, compliance-checked, ready-to-launch recruitment campaigns.

- **Live Prototype:** https://edmo-360-campaign-planner-three.vercel.app/
- **GitHub Repository:** https://github.com/KRISHNAKANT-KUSHWAHA/edmo-360-campaign-planner

> All data in this project is fictional (`example.edu`). Launches are simulated — no real ads are published, no money is spent, and no real emails are sent.

---

## What You Can Do

1. **Create a Brief** — Enter event type, program, title, date/time, audience, registration goal, and paid budget (USD).
2. **Review Recommendations** — Pick from 4 paid channels (**Google Search**, **Meta**, **LinkedIn**, **Retargeting**), edit budgets, and see estimated registrations against your goal.
3. **Generate & Edit Drafts** — Automatically creates an ad for each selected channel, a landing page, and a registration form. Edit, regenerate, or approve each one individually.
4. **Automatic Compliance Checks** — Blocks approval when copy exceeds channel limits, promises admission or job outcomes, or removes email consent.
5. **Simulated Launch** — Only unlocks once every asset is approved. Requires an explicit confirmation step, locks the campaign, and records a launch receipt.
6. **Role Access & Audit Log** — **Marketing** users have full access; **Admissions** advisors are blocked in both the UI and API (`403`). Every edit, approval, and launch is logged with user, timestamp, and action.
7. **Chat Assistant (Optional Stretch)** — Run the same workflow using plain language (for example: *"Plan a webinar for the Online MBA on Jan 14 with $4,000"*), with **Confirm / Cancel** buttons before every approval, brief creation, or launch.

---

## Setup (5 Commands)

You need **Node.js 22+** and a **PostgreSQL** database (Supabase or Neon).

```powershell
# 1. Install packages
npm ci --legacy-peer-deps

# 2. Copy the example environment file (then fill in your values in .env)
Copy-Item .env.example .env

# 3. Run database migrations and seed demo accounts
npm run db:setup

# 4. Run tests
npm test

# 5. Start the app
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Demo Login Accounts

Passwords are **never committed** to Git. They are read from your `.env` file (minimum 12 characters) and shared privately in the submission notes for reviewers.

| Role | Email | Password Variable in `.env` | Access |
| --- | --- | --- | --- |
| **Marketing** | `marketing@example.edu` | `MARKETING_PASSWORD` | Full access to create, edit, approve, and launch campaigns |
| **Admissions** | `advisor@example.edu` | `ADMISSIONS_PASSWORD` | Blocked from the planner (shows **Access Denied** and returns `403` from APIs) |

> **Tip:** If you ever change `MARKETING_PASSWORD` or `ADMISSIONS_PASSWORD` in `.env`, re-run `node prisma/seed.mjs` (or `npm run db:setup`) so the hashed passwords in PostgreSQL stay in sync.

---

## Environment Variables

Keep your real values inside `.env` (never commit `.env` to Git).

**Required:**
- `DATABASE_URL` — Pooled PostgreSQL connection string (append `?pgbouncer=true` on Supabase port `6543`)
- `DIRECT_URL` — Direct PostgreSQL connection string for migrations (Supabase port `5432`)
- `AUTH_URL` — `http://localhost:3000` locally, or your live Vercel URL in production
- `AUTH_SECRET` — A random 32-byte secret string for sessions
- `MARKETING_PASSWORD` — Password (12+ chars) for `marketing@example.edu` (full access)
- `ADMISSIONS_PASSWORD` — Password (12+ chars) for `advisor@example.edu` (blocked)

**Optional (AI copy generation):**
- `OPENROUTER_API_KEY` & `OPENROUTER_MODEL` *(defaults to `openrouter/free`)*
- `GEMINI_API_KEY` & `GEMINI_MODEL` *(defaults to `gemini-3.5-flash-lite`)*
- `AUTH_TRUST_HOST=true` *(needed if running `npm start` locally behind a custom host)*

> If no AI key is set (or a provider fails/times out), the app automatically uses built-in offline templates.

---

## How It Works (Architecture)

```mermaid
flowchart LR
  UI["Next.js App Router + Tailwind"] --> API["API Routes (/api/briefs, /api/flow, /api/audit)"]
  API --> Auth["Auth.js + DB Role Check"]
  Auth --> Rules["Forecasts, Checks & Launch Gates"]
  Rules --> Gen["Templates + Optional LLM"]
  Rules --> DB[("PostgreSQL (Prisma)")]
  DB --> Audit["Audit Log"]
```

- Every page and API endpoint verifies the logged-in user's role in the database.
- All compliance checks, budget checks, and launch gates are enforced on the **server**, not just in the browser.
- Every update sends the current `version` number to prevent overwriting stale data (`409 Conflict`).

---

## Data Model

```mermaid
erDiagram
  User ||--o{ CampaignBrief : creates
  CampaignBrief ||--o| CampaignPlan : has
  CampaignPlan ||--|{ CampaignOption : offers
  CampaignPlan ||--o{ Asset : contains
  CampaignOption o|--o| Asset : targets
  CampaignBrief ||--|{ AuditLog : records
  User ||--o{ AuditLog : performs
```

- **User** — Accounts with role `MARKETING` or `ADMISSIONS`.
- **CampaignBrief** — Event details, UTC start time, timezone, goal, budget (in cents), and version.
- **CampaignPlan** — Moves from `PROPOSED` → `APPROVED` → `LAUNCHED` (saves a launch manifest).
- **CampaignOption** — 4 paid channels with cost per registration, editable budget, and selected state.
- **Asset** — Ads (one per selected channel), landing page, and registration form with revision tracking.
- **AuditLog** — Append-only history of every action, user, timestamp, and details.

---

## Key Decisions

- **Money in integer cents** — Avoids floating-point rounding bugs (e.g., `$19.99` is stored as `1999`).
- **Offline-first generation** — Works reliably without API keys using template rotation; optionally upgrades to OpenRouter or Gemini with automatic fallback.
- **Strict server checks** — Character limits (`Google Search 30/90`, `LinkedIn 70/150`, `Meta & Retargeting 40/125`), outcome-promise blocking, and unchecked email consent are checked on both approval and launch.
- **Accessible, mobile-friendly UI** — Clean responsive layout for mobile, tablet, and desktop with keyboard focus traps on modals/drawers and inline form errors.

---

## Tests

Run all automated tests with:

```powershell
npm test
```

Latest run: **7 test files passed, 1 skipped (live provider)** — **56 tests passed**.  
Tests cover budget math, USD/date validation, Google 30/90 & 31/91 limits, promise blocking, email consent, launch gates, chat intent parsing, optional LLM fallback, and PostgreSQL migration constraints.

---

## Deploying on Vercel

- **Framework Preset:** Next.js
- **Node.js Version:** `22.x`
- **Install Command:** `npm ci --legacy-peer-deps`
- **Build Command:** `npm run build`
- Add the environment variables listed above in **Vercel → Settings → Environment Variables**, and set `AUTH_URL` to your deployed `https://*.vercel.app` URL.

---

## How AI Coding Tools Were Used

I used AI coding tools as pair-programmers to move faster within the 2-day timeline, while keeping full ownership of the design, rules, security checks, and testing:

- **Codex:** Planned the architecture, Prisma schema/migrations, Auth.js setup, API routes (`/api/briefs`, `/api/flow`, `/api/audit`), OpenRouter/Gemini generator with template fallback, planner integration, and backend/migration tests.
- **Antigravity:** Built the Brief Form + validation tests, split-screen login page, progress stepper, analytics dashboard + SVG chart, asset review cards, launch modal, audit timeline/drawer, chat panel + intent parser tests, mobile/accessibility QA report (`docs/ui-qa.md`), and this README.

Every generated file was reviewed carefully, tested with `npm test` (56 passing tests), type-checked with `npx tsc --noEmit`, and verified with `npm run build`. I understand how each part works and am ready to walk through the code in the review call.

---

## What I Would Build Next

- End-to-end Playwright tests for both Marketing and Admissions flows across mobile and desktop.
- A dedicated audit history view using the standalone `AuditTimeline` component.
- Draft version diffing and multi-institution support.
