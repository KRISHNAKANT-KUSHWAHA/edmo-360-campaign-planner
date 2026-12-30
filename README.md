# EDMO 360 Campaign Planner — Connected University

A full-stack campaign planning prototype for **Connected University** built for the **EDMO SDE Intern Assignment**. Marketing users turn an event brief into approved, compliance-checked, ready-to-launch recruitment campaigns (simulated), while Admissions advisors are blocked in both the UI and API.

> Fictional institution and data only (`example.edu`). No student records, live ad spend, or outbound email.

---

## Quick Setup (≤ 5 Commands)

Requires **Node.js 22.19+** and a PostgreSQL database (e.g., Supabase or Neon).

```powershell
# 1. Create your local environment file (then fill values privately)
Copy-Item .env.example .env

# 2. Install dependencies and generate the Prisma client
npm ci --legacy-peer-deps

# 3. Deploy Prisma migrations and seed fictional accounts
npm run db:setup

# 4. Run the test suite
npm test

# 5. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Environment Variables (`.env`)

Never commit `.env` or real credentials.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Pooled PostgreSQL connection string (append `?pgbouncer=true` on Supabase transaction pooler port `6543`) |
| `DIRECT_URL` | Direct/session PostgreSQL connection string for Prisma migrations (port `5432`) |
| `AUTH_SECRET` | Random 32-byte secret for Auth.js JWT sessions |
| `AUTH_URL` | Exact app origin, e.g. http://localhost:3000 or your deployed HTTPS URL |
| `OPENROUTER_API_KEY` | Optional server-only key for remote copy generation |
| `OPENROUTER_MODEL` | Defaults to openrouter/free |
| `MARKETING_PASSWORD` | Password (12+ chars) for seeded `marketing@example.edu` (**full access**) |
| `ADMISSIONS_PASSWORD` | Password (12+ chars) for seeded `advisor@example.edu` (**blocked — 403 / access denied**) |

*(In public submissions, provide demo passwords privately in your submission notes rather than committing them to Git.)*

---

## Architecture Sketch

```mermaid
flowchart LR
  UI["Next.js App Router + Tailwind v4"] --> API["Route Handlers (/api/briefs, /api/flow)"]
  API --> Auth["Auth.js Credentials + DB Role Check"]
  Auth --> Rules["Forecasts, Compliance Checks & Launch Gates"]
  Rules --> Gen["Templates or optional Gemini"]
  Rules --> DB[("PostgreSQL via Prisma 6")]
  DB --> Audit["Append-only AuditLog"]
```

- **Auth & Roles:** Auth.js v5 Credentials provider with JWT sessions storing `user.id`. Every server page and API route re-checks the user's current `role` in PostgreSQL via `plannerAccess()` (`401` unauthenticated, `403` for Admissions).
- **Optimistic Locking:** Every mutation after creation requires the displayed brief `version` and atomically increments it inside Prisma; stale or illegal transitions return `409 Conflict`.
- **Server-Side Enforcement:** Budget limits, character counts, outcome-promise blocking, email-consent validation, approval gates, and launch confirmation are all enforced on the server — not only in the UI.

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

- **`CampaignBrief`:** Event details, UTC start time (`startsAt`), IANA `timeZone`, positive integer `registrationGoal`, integer `paidBudgetCents`, and `version` for concurrency control.
- **`CampaignPlan`:** `PROPOSED` → `APPROVED` → `LAUNCHED`, with immutable `launchManifest` JSON captured at launch.
- **`CampaignOption`:** 4 paid channels (`GOOGLE_SEARCH`, `META`, `LINKEDIN`, `RETARGETING`) with illustrative cost-per-registration rates (`$40`, `$25`, `$80`, `$20`), editable budgets, and selection state.
- **`Asset`:** `AD` (one per selected channel), `LANDING_PAGE`, and `REGISTRATION_FORM` with `revision`, `approvedRevision`, and `approvedAt`.
- **`AuditLog`:** Append-only table recording `actorId`, `action`, `target`, `version`, JSON `details`, and `occurredAt`.

---

## Key Decisions

1. **Integer Cents for Money:** All budgets and costs per registration are stored in integer USD cents to eliminate floating-point rounding bugs (e.g., `19.99` → `1999`).
2. **Offline-First Text Generation:** Template-based generation works reliably with zero external keys or network calls, rotating variants on regeneration using the asset revision number.
3. **Unicode Code-Point Limits & Compliance Checks:** Enforces Google Search (`30` headline / `90` description), Meta & Retargeting (`40`/`125`), and LinkedIn (`70`/`150`) limits, blocks admission/job promise phrases, and requires an email-consent field with an unchecked default.
4. **Immutable Launch Manifest:** Launch requires `confirmed: true`, matching `version`, and every expected asset approved at its current revision. Launching locks further edits and records a full snapshot in `AuditLog`.
5. **Reusable UI Components:** Modular client components live in `src/components/brief/`, `src/components/login/`, `src/components/ui/CampaignStepper.tsx`, and `src/components/planner/` with accessible labels, keyboard focus rings, inline errors, and pending states.

---

## Chat, generation and history

Open the floating chat assistant and preview “Plan a webinar for the Online MBA on Jan 14 with $4,000”. Review the date, local time, audience, registration goal and amount. Without a year the date rolls forward. Without a date the preview uses 14 days from today. Default time is 5 pm local, audience is prospective students and goal is 100 registrations. Try “Select all”, “Set Google to $500”, “Approve plan”, “Edit Google headline: Explore our MBA”, “Approve Google”, “Regenerate form” and “Launch”. Each action needs a separate confirmation. Chat understands supported English patterns locally. The transcript is temporary. Campaign changes persist.

Set OPENROUTER_API_KEY in the server environment to use OpenRouter (default OPENROUTER_MODEL is openrouter/free). It takes priority over Gemini. Restart after changes. Leave all provider keys unset for offline templates. For Gemini use GEMINI_API_KEY or LLM_API_KEY instead. GEMINI_MODEL selects the model. This sends fictional event data and example copy to the selected provider for recommendations and drafts. Timeouts and invalid output fall back to templates. Open View activity history to inspect the generation source and saved changes. The drawer reads paginated GET /api/audit?id=… results.

Set AUTH_URL to the exact origin used in your browser. Keep credentials in .env locally and in the host's server environment for deployment.

## Testing

The marketing dashboard displays totals, a channel budget breakdown and a searchable campaign table. Open a row to resume a campaign. Choose New Campaign for a new event.

The live OpenRouter test is opt-in. In PowerShell with a configured key run `$env:RUN_PROVIDER_CHECK='1'; node --env-file=.env node_modules/vitest/vitest.mjs run tests/provider.live.test.ts`. It sends fictional examples and does not write to the database.

Run all unit and embedded database tests with:

```powershell
npm test
```

Coverage includes:
- `src/components/brief/briefValidation.test.ts` — USD-to-cents conversion edge cases, integer goal checks, local-to-UTC date validation, timezone fallback, and full-form validation.
- `tests/optional.test.ts` covers chat proposals, mocked Gemini output and fallback. For a live API check, use `node scripts/access-check.mjs` on 127.0.0.1:3199 with matching AUTH_URL. Adding `--simulate` creates one fictional campaign through simulated launch.
- `tests/forecast.test.ts` — Equal budget split rounding and registration estimates.
- `tests/assets.test.ts` — Inclusive Google 30/90 limits, rejection of 31/91, promise blocking, required email consent, empty/overspend plan blocking, and launch-readiness revision checks.
- `tests/migration.test.ts` — Isolated in-memory PostgreSQL (`pglite`) migration verification.

---

## How AI Coding Tools Were Used

- **Codex:** Planned the architecture, created the Prisma schema and migrations, Auth.js scaffolding, forecast/compliance/workflow API routes (`/api/briefs`, `/api/flow`), `Review.tsx`, `Workspace.tsx`, and backend/migration tests.
- **Antigravity:** Built the accessible `BriefForm` + conversion/validation helpers and tests (`src/components/brief/`), polished the responsive split-screen login page (`src/app/page.tsx`, `src/components/login/`), built the reusable `CampaignStepper` (`src/components/ui/CampaignStepper.tsx`), built standalone planner UI components (`AssetReviewCard`, `LaunchConfirmationModal`, `AuditLogDrawer` in `src/components/planner/`), diagnosed the Auth.js `UntrustedHost` error, and updated this `README.md`.

All generated code was reviewed against the assignment requirements and verified with automated tests and TypeScript checks.

---

## What We Would Build Next

- **End-to-end tests** (Playwright) verifying the full browser flow for both Marketing and Admissions accounts.
- Add end-to-end browser coverage of chat confirmation expiry after campaign switches.
