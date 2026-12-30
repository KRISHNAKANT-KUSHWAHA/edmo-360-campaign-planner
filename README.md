# EDMO 360 Campaign Planner — Connected University

A full-stack campaign planning prototype for **Connected University** built for the **EDMO SDE Intern Assignment**. Marketing users turn an event brief into approved, compliance-checked, ready-to-launch recruitment campaigns (simulated), while Admissions advisors are blocked in both the UI and API.

> Fictional institution and data only (`example.edu`). No student records, live ad spend, or outbound email.

---

## Quick Setup (≤ 5 Commands)

Requires **Node.js 22.19+** and a PostgreSQL database (e.g., Supabase or Neon).

```powershell
# 1. Install dependencies
npm ci --legacy-peer-deps

# 2. Create your local environment file (then fill values privately)
Copy-Item .env.example .env

# 3. Deploy Prisma migrations and seed fictional accounts
npm run db:setup

# 4. Run the test suite
npm test

# 5. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Environment Variables (`.env`)

Never commit `.env` or real credentials. See [.env.example](.env.example).

### Required
| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Pooled PostgreSQL connection string (append `?pgbouncer=true` on Supabase transaction pooler port `6543`) |
| `DIRECT_URL` | Direct/session PostgreSQL connection string for Prisma migrations (port `5432`) |
| `AUTH_URL` | Base URL for Auth.js callbacks (e.g., `http://localhost:3000` locally) |
| `AUTH_SECRET` | Random 32-byte secret for Auth.js JWT sessions |
| `MARKETING_PASSWORD` | Password (12+ chars) for seeded `marketing@example.edu` (**full access**) |
| `ADMISSIONS_PASSWORD` | Password (12+ chars) for seeded `advisor@example.edu` (**blocked — 403 / Access Denied**) |

### Optional (LLM Text Generation & Host Config)
| Variable | Purpose |
| --- | --- |
| `OPENROUTER_API_KEY` | Optional OpenRouter API key (takes priority if set; falls back to offline templates on error/timeout) |
| `OPENROUTER_MODEL` | Optional OpenRouter model name (defaults to `openrouter/free`) |
| `GEMINI_API_KEY` | Optional Google Gemini API key (used if OpenRouter key is not set; falls back to templates on error) |
| `GEMINI_MODEL` | Optional Gemini model name (defaults to `gemini-3.5-flash-lite`) |
| `AUTH_TRUST_HOST` | Set to `true` when running `next start` behind a custom host/proxy (`src/auth.ts` auto-trusts Vercel and `development`) |

*(For public submissions, share demo passwords privately in your submission notes rather than committing them to Git.)*

---

## Architecture Sketch

```mermaid
flowchart LR
  UI["Next.js App Router + Tailwind v4"] --> API["Route Handlers (/api/briefs, /api/flow, /api/audit)"]
  API --> Auth["Auth.js Credentials + DB Role Check"]
  Auth --> Rules["Forecasts, Compliance Checks & Launch Gates"]
  Rules --> Gen["TextGenerator (Templates + OpenRouter/Gemini)"]
  Rules --> DB[("PostgreSQL via Prisma 6")]
  DB --> Audit["Append-only AuditLog"]
```

- **Auth & Roles:** Auth.js v5 Credentials provider with JWT sessions carrying `user.id`. Every server page and API route re-checks the user's current `role` in PostgreSQL via `plannerAccess()` (`401` unauthenticated, `403` for Admissions).
- **Optimistic Locking:** Every mutation after creation requires the displayed brief `version` and atomically increments it inside Prisma; stale or illegal transitions return `409 Conflict`.
- **Server-Side Enforcement:** Budget limits, Unicode code-point character limits, outcome-promise blocking, email-consent validation, approval gates, and launch confirmation are all enforced on the server — not only in the UI.
- **Stretch Chat Assistant:** `PlannerChatPanel` maps plain-language prompts (e.g., `"Plan a webinar for the Online MBA on Jan 14 with $4,000"`) to the exact same API endpoints and requires explicit **Confirm / Cancel** buttons before every brief creation, approval, or launch.

---

## Project Structure

```text
prisma/
  schema.prisma            # User, CampaignBrief, CampaignPlan, CampaignOption, Asset, AuditLog
  seed.mjs                 # Seeds fictional marketing@example.edu & advisor@example.edu
  migrations/              # PostgreSQL migrations
src/
  auth.ts                  # Auth.js Credentials config & DB-backed plannerAccess()
  app/
    layout.tsx             # Global header & metadata
    page.tsx               # Responsive split-screen sign-in page
    api/
      auth/[...nextauth]/  # Auth.js handler
      briefs/route.ts      # GET/POST/PATCH briefs & channel options
      flow/route.ts        # POST generate, edit, regenerate, approve, launch
      audit/route.ts       # GET paginated AuditLog (BigInt ID serialized as string)
    planner/
      page.tsx             # Server-guarded planner entry (401 redirect, 403 Access Denied)
      loading.tsx          # Route loading skeleton
      Workspace.tsx        # Main orchestrator (Dashboard, Stepper, Brief, Options, Review, History, Chat)
      Review.tsx           # Asset review grid & Launch confirmation modal wiring
      History.tsx          # AuditLog drawer wiring
  components/
    dashboard/             # CampaignDashboard, StatCards, BudgetDistribution (SVG), CampaignTable, DashboardSkeleton, metrics
    brief/                 # BriefForm, FormField, briefValidation
    planner/               # AssetReviewCard, LaunchConfirmationModal, AuditLogDrawer
    chat/                  # PlannerChatPanel, chatIntentParser
    login/                 # LoginFormFields, SubmitButton
    ui/                    # CampaignStepper
    audit/                 # AuditTimeline (standalone reusable timeline view)
  lib/
    db.ts                  # Prisma client singleton
    forecast.ts            # Channel rates, equal-cent split, registration estimates
    assets.ts              # Compliance checks, character limits, offline templates
    generator.ts           # OpenRouter / Gemini / offline template fallback generator
    chat.ts                # Server-safe chat intent proposal logic
    inputs.ts              # Strict Zod schemas
tests/                     # Forecast, assets/compliance, migration (pglite), optional/live provider tests
scripts/
  access-check.mjs         # API role-access verification script
docs/
  architecture.md          # Design & verification plan
  ui-qa.md                 # 360px / 768px mobile & accessibility QA report
```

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

- **`CampaignBrief`:** Event details, UTC `startsAt`, IANA `timeZone`, positive integer `registrationGoal`, integer `paidBudgetCents`, and `version`.
- **`CampaignPlan`:** `PROPOSED` → `APPROVED` → `LAUNCHED`, with immutable `launchManifest` JSON captured at launch.
- **`CampaignOption`:** `GOOGLE_SEARCH` (`$40`), `META` (`$25`), `LINKEDIN` (`$80`), `RETARGETING` (`$20`) illustrative CPRs, editable budgets, and selection state.
- **`Asset`:** `AD` (one per selected channel), `LANDING_PAGE`, and `REGISTRATION_FORM` with `revision`, `approvedRevision`, and `approvedAt`.
- **`AuditLog`:** Append-only log recording `actorId`, `action`, `target`, `version`, JSON `details`, and `occurredAt`.

---

## Key Decisions

1. **Integer Cents for Money:** All budgets and CPRs use integer USD cents to avoid floating-point rounding bugs (e.g., `19.99` → `1999`).
2. **Offline-First Text Generation:** Works with zero API keys using deterministic templates; optionally upgrades to **OpenRouter** or **Gemini** with automatic template fallback on any error/timeout.
3. **Unicode Code-Point Limits & Compliance Checks:** Enforces Google Search (`30`/`90`), LinkedIn (`70`/`150`), and Meta/Retargeting (`40`/`125`), blocks admission/job outcome promises across all visible fields, and requires an unchecked `emailConsent` field.
4. **Immutable Launch Manifest:** Launch requires `confirmed: true`, matching `version`, and every expected asset approved at its current revision; locks all further edits.
5. **Accessible, Responsive UI:** Full keyboard focus traps on modals/drawers, inline validation alerts, `360px`/`768px` responsive cards, and native interactive SVG charts.

---

## Testing

```powershell
npm test
```

Latest verified run: **7 test files passed, 1 skipped (live provider)** · **56 passed, 1 skipped (57 total)**
- `src/components/brief/briefValidation.test.ts` (13) — USD-to-cents, goal integers, UTC dates, form validation
- `src/components/dashboard/metrics.test.ts` (6) — KPI aggregation, zero-budget/zero-campaign safety, SVG distribution, filters
- `src/components/chat/chatIntentParser.test.ts` (8) — Plain-language parsing, year rollover, confirmation flags
- `tests/forecast.test.ts` (4) — Equal-split rounding and registration estimates
- `tests/assets.test.ts` (12) — Google 30/90 & 31/91, promise blocking, email consent, launch gates
- `tests/optional.test.ts` (12) — Optional provider fallback & extended checks
- `tests/migration.test.ts` (1) — Isolated in-memory PostgreSQL (`pglite`) migration constraints
- `tests/provider.live.test.ts` (1 skipped unless `RUN_PROVIDER_CHECK=1`)

---

## How AI Coding Tools Were Used

- **Codex:** Architecture design, Prisma schema/migrations, Auth.js setup, API routes (`/api/briefs`, `/api/flow`, `/api/audit`), `generator.ts` (OpenRouter/Gemini + fallback), `Workspace.tsx`, `Review.tsx`, `History.tsx`, `access-check.mjs`, and backend/migration tests.
- **Antigravity:** `BriefForm` + validation helpers/tests, split-screen login UI, `CampaignStepper`, `CampaignDashboard` suite + native SVG chart + tests, `AssetReviewCard`, `LaunchConfirmationModal`, `AuditLogDrawer`, `AuditTimeline`, `PlannerChatPanel` + intent parser + tests, `docs/ui-qa.md` mobile/accessibility audit, modal focus traps, and `README.md`.

All code was verified with `npm test` and `npx tsc --noEmit`.

---

## What We Would Build Next

- Add **Playwright E2E tests** verifying the full browser flow for both Marketing and Admissions accounts at `360px`, `768px`, and desktop.
- Wire the standalone `AuditTimeline` component into a dedicated `/planner/[id]/audit` view alongside the drawer.
- Add multi-institution tenancy and persistent draft version diffs.
