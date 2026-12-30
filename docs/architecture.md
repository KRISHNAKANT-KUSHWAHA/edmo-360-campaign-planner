# Connected University campaign planner

Design for a two-day prototype. One fictional institution, shared Marketing workspace, USD, simulated launches. No student records, live ad spending or outbound email.

## System boundaries

```mermaid
flowchart LR
  UI[Next.js App Router + Tailwind] --> API[Route handlers]
  API --> Auth[Auth.js session + database role]
  Auth --> Service[Campaign service]
  Service --> Rules[Forecasts and approval rules]
  Service --> Gen[TextGenerator]
  Gen --> Templates[Offline templates]
  Gen -. optional .-> LLM[Server-side LLM]
  Service --> DB[(Supabase PostgreSQL via Prisma)]
```

Deploy one Next.js TypeScript app on Vercel. Use the pooled DATABASE_URL for requests and DIRECT_URL for Prisma 6 migrations. Apply migrations once before deployment. Keep AUTH_SECRET, database credentials, demo seed passwords and optional LLM_API_KEY outside source control. Seed marketing@example.edu and advisor@example.edu with hashed passwords. Use Auth.js Credentials with JWT sessions carrying user ID. No public signup or client-controlled roles.

Check the current database role in the server page and every planner endpoint, including reads, generation, history and launch. Redirect advisors to an access-denied page. API returns 401 without authentication and 403 for Admissions before looking up a campaign. Verify same origin on writes, accept JSON only, validate strict Zod schemas and never accept actor, role, cost rates, approvals or forecasts from the browser. Disable shared caching.

## Data model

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

The brief UUID identifies the whole workflow. A plan shares that key. Channel identifies an option within a plan. An ad references that exact pair. Shared assets have no channel. A partial unique index allows only one of each shared kind per plan. Audit rows retain actor, database time, action, brief version, target (brief, plan, option/channel or asset/UUID) and JSON details. Record changed fields with before/after values, generator source, approved revisions and launch snapshot as applicable. No log update/delete endpoints. Grant the runtime role SELECT and INSERT only on audit rows and sequence usage. Serialize BigInt IDs as strings.

## Screens and API

Dashboard lists briefs with progress and resume links. /planner/[id] loads the saved aggregate, including validation errors and computed totals. Show a stepper, goal and spend summary, editable asset previews, launch review dialog, receipt and activity drawer. Show save errors inline and retain unsaved input on conflicts.

Routes below use /api/briefs as the base. Each successful mutation returns the updated aggregate and version. Use 201 on create, 404 for missing resources, 409 for stale versions or illegal transitions, 422 with field errors for invalid input.

| Method and suffix | Server behavior |
| --- | --- |
| GET / and POST / | List or create a brief with event type, program, title, start instant, IANA time zone, audience, positive registration goal and paid budget |
| GET /{id} | Return complete state for reload |
| PATCH /{id} | Edit before approval. Invalidate proposed options and plan in the same transaction, retaining history |
| POST /{id}/recommendations | From brief only, create proposed plan and four options |
| PATCH /{id}/options/{channel} | Proposed only. Change selection or budget |
| POST /{id}/approve | Validate selection and freeze plan. Create all drafts atomically with approval |
| PATCH /{id}/assets/{assetId} | Replace typed content, increment revision and clear approval |
| POST /{id}/assets/{assetId}/regenerate | Replace only this draft using the same revision rules |
| POST /{id}/assets/{assetId}/approve | Validate current content and record approved revision and time |
| POST /{id}/launch | Require explicit confirmation and matching version. Recheck all gates and save receipt |
| GET /{id}/audit | Paginate by descending audit ID |

Every write after creation requires the displayed brief version. In a short Prisma transaction conditionally increment the brief version where ID and version match, reload related state, enforce rules, mutate and append audit entries. Roll back everything on failure. Scope asset queries by both IDs. Run any slow generation after authorization and preliminary checks but before the transaction. Reject stale output using the same version check. A repeated launch cannot create another event. Refresh to retrieve the existing receipt.

## Decisions and rules

1. **Forecast.** Use four paid channels with illustrative costs per registration of $40 Google Search, $25 Meta, $80 LinkedIn and $20 retargeting. Divide the budget equally in cents, distributing leftover cents in that order. Start unselected. Tailor audiences and rationales to the brief, e.g. searchers for the program versus prior visitors who have not registered. Compute floor(budgetCents / costPerRegistrationCents) per channel and sum selected estimates. Show remaining spend and goal gap. Require at least one selected option, positive selected budgets and total within budget. Missing the goal warns without blocking. These defaults and budget rules are product choices.
2. **Generation.** TextGenerator exposes recommend(brief) for audience and rationale by channel and draft(brief, selectedOptions, kind, channel?) for a single asset. The server owns channel IDs, costs and calculations. TemplateGenerator works without network or keys. Optional LlmGenerator uses the same typed output, timeouts and template fallback on errors. Validate output shape before storage. Never let generated text trigger an action. Regeneration rotates template variants using revision.
3. **Drafts.** Exactly one ad for each selected channel, one shared landing page and one shared registration form. Store plain text JSON. Ads require headline and description. Landing pages require heading, body and CTA. Forms require title, email input and fields with unique keys, type, label and required flag. Allow incomplete or over-limit copy to be saved for correction. Render escaped text. Edits and regeneration are allowed only in APPROVED plan state, even for previously approved assets.
4. **Approval.** Reject blank required copy. Count Unicode code points including spaces. Google Search headline/description limits are 30/90 inclusive. Prototype limits for Meta and retargeting are 40/125 and LinkedIn 70/150. Check every visible field, including form labels, for promises. Normalize case, Unicode, punctuation and whitespace. Flag variants such as “guaranteed admission”, “you will be accepted”, “100% placement” and “we guarantee a job”. Maintain tested patterns with field-specific messages. Pattern matching can miss paraphrases and flag harmless wording. Require an explicit emailConsent checkbox with a meaningful email permission label and unchecked default. Check on server approval and again at launch.
5. **Launch.** Readiness is derived. Compare actual asset keys to the expected set from frozen selections, reject empty or incomplete sets, require each approvedRevision to equal revision and revalidate content. Confirmation sends confirmed=true with version. Store LAUNCHED, timestamp and immutable JSON manifest listing channels, budgets, estimates and asset IDs, revisions and content. Lock all edits. No external provider calls.

## Verification plan

Use Vitest for pure rules and route integration tests against isolated PostgreSQL with migrations applied.

- Google permits 30/90 and rejects 31 or 91 independently.
- Reject admission and job promises across ads, landing pages and form labels.
- Reject missing, prechecked or mistyped consent controls.
- Check rounding and deselection. A $4,000 equal split estimates 25 + 40 + 12 + 50 = 127.
- Block empty, zero-funded and over-budget selections.
- Verify advisors cannot load the planner or read/write through direct API calls.
- Verify offline approval creates exactly N + 2 drafts and persists after reload.
- Editing or regenerating an approved asset invalidates approval.
- Missing assets, stale approval or missing confirmation block launch.
- Two concurrent launch attempts produce one receipt and one launch event.
- Failed audit insertion rolls back the associated mutation.
- Verify launched plans are read-only and history identifies the acting user.

Chat uses local English patterns and previews each action before a separate confirmation. The route table above describes the initial design. POST /api/briefs creates a brief and options atomically. PATCH /api/briefs saves budgets and selections. POST /api/flow handles plan approval, edits, regeneration, individual approvals and launch. GET /api/audit?id= returns paginated events. Brief editing remains future work.
