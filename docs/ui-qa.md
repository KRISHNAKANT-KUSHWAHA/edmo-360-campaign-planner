# EDMO 360 Campaign Planner — Mobile Usability & Accessibility QA

**Review type:** Static code review (no app code edited, no `.env` accessed, no campaigns created, no build or deploy executed).  
**Target viewports:** `360px` (compact mobile) and `768px` (tablet portrait).  
**Date:** 2026-12-30

---

## Summary

The component architecture is clean, uses semantic HTML in most places, and provides solid inline validation, status badges, and responsive layouts. The highest-priority issues to fix before final demo/submission are:

1. **High:** Focus hijacking on every new chat message & `100vh` mobile clipping in `PlannerChatPanel`.
2. **High:** Missing Cancel/Discard action on dirty `AssetReviewCard`, leaving sibling cards disabled with no obvious reset button.
3. **High:** Missing focus trap, initial focus, and `max-h-[90dvh] overflow-y-auto` in `LaunchConfirmationModal`.
4. **Medium:** Floating `Assistant` button overlaps bottom-right actions at `360px` / `768px` (no bottom padding reserved).
5. **Medium:** `CampaignTable` switches to desktop 6-column table at `768px` (`md:`), causing tight horizontal scrolling inside `p-8`.
6. **Medium:** `float-right` sign-out button in `src/app/planner/page.tsx` and tight `FormField` header wrapping on long IANA time zones.

---

## Findings by Area

### 1. Dashboard (`src/components/dashboard/`)

| Severity | Viewport | File & Reference | Finding | Suggested Fix |
| --- | --- | --- | --- | --- |
| Medium | `768px` | [CampaignTable.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/components/dashboard/CampaignTable.tsx#L157) | 6-column table activates at `md:` (`768px`). Inside `max-w-6xl p-4 sm:p-8` (`704px` inner width), columns like `Campaign`, `Budget`, `Registrations`, `Status`, and `Action` force horizontal scrolling. | Switch table breakpoint from `md:block` / `md:hidden` to `lg:block` / `lg:hidden` so tablet portrait uses the cleaner stacked card list. |
| Low | `360px` | [CampaignTable.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/components/dashboard/CampaignTable.tsx#L101-L114) | Status filter pills (`All`, `Proposed`, `In review`, `Launched`) use `py-1`, producing ~26px tall touch targets (below 44px mobile guideline). | Increase to `py-2 px-3` or add `min-h-10` on mobile (`sm:py-1`). |
| Low | `360px` | [BudgetDistribution.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/components/dashboard/BudgetDistribution.tsx#L108-L120) | Interactive SVG `<circle>` slices use `tabIndex={0}` and `role="button"`. Focus rings on rotated SVG circles render inconsistently across mobile browsers and some screen readers. | Keep SVG `aria-hidden="true"` or decorative, and drive keyboard/screen-reader focus primarily through the synced legend `<button>` list below the chart. |
| Low | `360px` | [BudgetDistribution.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/components/dashboard/BudgetDistribution.tsx#L141-L176) | Legend rows are clean, though very long currency values combined with `w-9` percentage column can crowd channel labels on narrow cards. | Ensure `gap-2` and `min-w-0` remain and allow `flex-wrap` for extreme font scaling. |
| Pass | Both | [StatCards.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/components/dashboard/StatCards.tsx#L15-L18) | Responsive `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`, `tabular-nums`, proper `role="progressbar"` with `aria-valuenow/min/max`. | No change required. |
| Pass | Both | [DashboardSkeleton.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/components/dashboard/DashboardSkeleton.tsx#L4-L8) | Uses `role="status"` and `.sr-only` loading label; mirrors loaded layout cleanly. | Optional: respect `motion-reduce:animate-none`. |

---

### 2. Brief Form (`src/components/brief/`)

| Severity | Viewport | File & Reference | Finding | Suggested Fix |
| --- | --- | --- | --- | --- |
| Medium | `360px` | [FormField.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/components/brief/FormField.tsx#L29-L41) | Label row uses `flex items-center justify-between gap-2` without `flex-wrap`. Long IANA time zone strings (e.g., `America/Argentina/Buenos_Aires`) can squeeze the `Event Date and Time` label on `360px` screens. | Add `flex-wrap` to the label row container. |
| Low | `360px` | [BriefForm.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/components/brief/BriefForm.tsx#L220-L234) | `Fill sample data` button has `py-2` (~34px height); comfortable on desktop, slightly below 44px touch target on mobile. | Add `min-h-10` on mobile (`min-h-10 sm:min-h-0`). |
| Pass | Both | [BriefForm.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/components/brief/BriefForm.tsx#L150-L180) | Explicit `<label htmlFor>`, `aria-invalid`, `aria-describedby`, `role="alert"` inline errors, focus moves to first invalid field on submit, `aria-busy`, synchronous `useRef` double-submit guard, footer stacks cleanly (`flex-col-reverse sm:flex-row`). | No change required. |

---

### 3. Chat Assistant (`src/components/chat/PlannerChatPanel.tsx`)

| Severity | Viewport | File & Reference | Finding | Suggested Fix |
| --- | --- | --- | --- | --- |
| High | Both | [PlannerChatPanel.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/components/chat/PlannerChatPanel.tsx#L46-L55) | `useEffect` runs on `[open, messages.length]` and calls `inputRef.current?.focus()` on **every new message**. When a user submits a prompt and a `Confirm` / `Cancel` card appears, focus is pulled back to the input instead of letting keyboard/screen-reader users reach `Confirm` naturally. | Only focus `inputRef` when `open` transitions from `false` → `true` (separate `useEffect` depending only on `[open]`). |
| High | `360px` | [PlannerChatPanel.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/components/chat/PlannerChatPanel.tsx#L151) | Drawer height uses `h-[min(640px,100vh)]`. On mobile browsers with dynamic toolbars and virtual keyboards, `100vh` can clip the header or composer off-screen. | Switch to `h-[min(640px,100dvh)]` and add safe-area bottom padding (`pb-[env(safe-area-inset-bottom)]`). |
| Medium | `360px` / `768px` | [PlannerChatPanel.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/components/chat/PlannerChatPanel.tsx#L123) + [Workspace.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/app/planner/Workspace.tsx#L47-L56) | Floating `Assistant` button (`fixed right-5 bottom-5`) can overlap bottom-right form submit or card `Approve` buttons because `main` reserves no bottom space. | Add `pb-24` to the planner `<main>` container (or `Workspace` root) on mobile/tablet. |
| Medium | Both | [PlannerChatPanel.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/components/chat/PlannerChatPanel.tsx#L212-L214) | When `blocked` is `true`, the `Confirm` button has `disabled={blocked}` but **no `disabled:` styling** (`disabled:opacity-50 disabled:cursor-not-allowed`), making it look clickable while disabled. | Add `disabled:cursor-not-allowed disabled:opacity-50` to `Confirm`. |
| Low | Both | [PlannerChatPanel.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/components/chat/PlannerChatPanel.tsx#L186) | Message log lacks `role="log"` / `aria-live="polite"`, so screen readers may not announce new assistant replies or confirmation prompts automatically. | Add `role="log" aria-live="polite" aria-relevant="additions"` on the scrollable message list. |

---

### 4. Review Cards (`src/app/planner/Review.tsx` & `src/components/planner/AssetReviewCard.tsx`)

| Severity | Viewport | File & Reference | Finding | Suggested Fix |
| --- | --- | --- | --- | --- |
| High | Both | [AssetReviewCard.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/components/planner/AssetReviewCard.tsx#L368-L407) + [Review.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/app/planner/Review.tsx#L48) | Typing a single character triggers `onDirty(id)`, which sets `editing` in `Review.tsx` and disables all **other** cards' `<fieldset>`. However, `AssetReviewCard` has **no `Cancel / Discard` button** to revert the draft and unlock sibling cards without saving or regenerating. | Add a `Discard` button when `dirty` is `true` that resets `draft` to `content`, sets `dirty = false`, and clears `editing` in `Review.tsx`. |
| Low | `360px` | [AssetReviewCard.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/components/planner/AssetReviewCard.tsx#L314-L328) | Inside `REGISTRATION_FORM`, field rows use `flex-wrap` with a `flex-1` `<input>`. On `360px` screens, long badge combinations (`email`, `Required`, `Unchecked default`) can force the input narrower than comfortable. | Add `min-w-[180px]` to the input wrapper div so badges wrap cleanly onto a second line on narrow viewports. |
| Low | `360px` | [AssetReviewCard.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/components/planner/AssetReviewCard.tsx#L371-L405) | Footer buttons (`Regenerate`, `Save edits`, `Approve`) use `py-1.5 text-xs` (~30px height), below the recommended 44px mobile touch target. | Use `min-h-10 sm:min-h-0` on action buttons and `gap-2` on mobile. |
| Pass | Both | [Review.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/app/planner/Review.tsx#L45) | Uses `grid items-start gap-5 lg:grid-cols-2`, cleanly single-column at both `360px` and `768px`. | No change required. |

---

### 5. Launch Dialog (`src/components/planner/LaunchConfirmationModal.tsx`)

| Severity | Viewport | File & Reference | Finding | Suggested Fix |
| --- | --- | --- | --- | --- |
| High | Both | [LaunchConfirmationModal.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/components/planner/LaunchConfirmationModal.tsx#L36-L51) | Modal sets `role="dialog" aria-modal="true"` and supports `Escape`, **but** does not move focus inside the dialog on open, does not trap `Tab` inside the modal, and does not restore focus to the `Review launch` button on close. | Move focus to the close button or confirmation checkbox when `open` becomes `true`, trap `Tab`/`Shift+Tab` inside the dialog container, and restore focus to `document.activeElement` captured before opening. |
| High | `360px` | [LaunchConfirmationModal.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/components/planner/LaunchConfirmationModal.tsx#L78) | Modal panel has no `max-h-[90dvh] overflow-y-auto`. On short mobile viewports or large font settings, the `Cancel` / `Confirm & Launch` footer can scroll out of view. | Add `max-h-[90dvh] flex flex-col overflow-hidden` on the panel and `overflow-y-auto` on the middle body section. |
| Low | `360px` | [LaunchConfirmationModal.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/components/planner/LaunchConfirmationModal.tsx#L93-L100) | Close icon button (`p-1.5` around `h-5 w-5`) is `32×32px`, slightly under 44px touch target. | Increase to `h-10 w-10 flex items-center justify-center`. |

---

### 6. Layout, Stepper, History & Navigation

| Severity | Viewport | File & Reference | Finding | Suggested Fix |
| --- | --- | --- | --- | --- |
| Medium | `360px` | [page.tsx (planner)](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/app/planner/page.tsx#L13-L16) | `Sign out` button uses `float-right`, which can misalign or collide with long `<h1>` headings on narrow `360px` screens. | Replace float with a `flex flex-wrap items-center justify-between gap-3` header row. |
| Low | `360px` | [layout.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/app/layout.tsx#L5) | Global header uses `px-8 py-5`; `px-8` feels slightly wide on `360px`. | Change to `px-4 sm:px-8`. |
| Low | Both | [AuditLogDrawer.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/components/planner/AuditLogDrawer.tsx#L41-L60) | Same focus-trap / initial-focus gap as `LaunchConfirmationModal`. | Move focus into drawer on open, trap `Tab`, and restore focus on close. |
| Low | Both | [History.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/app/planner/History.tsx#L14) | `entries.at(-1).id` assumes `entries` is non-empty when `older` is `true`, and trigger button has no vertical touch padding (`mb-4` only). | Guard `const lastId = entries.at(-1)?.id;` and add `py-2` to the button. |
| Pass | Both | [CampaignStepper.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/components/ui/CampaignStepper.tsx#L45-L67) | Dedicated mobile summary header + progress bar below `md:`, short labels at `sm:`–`md:`, full labels at `lg:`, `aria-current="step"`, `aria-disabled="true"`, and `.sr-only` status text. | No change required. |

---

## Whole-Project Status & What Remains

- **Working & verified earlier:** Auth (`trustHost` configured in `src/auth.ts`), Prisma schema/migrations, `BriefForm`, `CampaignDashboard`, `CampaignStepper`, `Review` (`AssetReviewCard` + `LaunchConfirmationModal`), `History` (`AuditLogDrawer`), `PlannerChatPanel`, `README.md`, and 38 passing Vitest tests (including `metrics.test.ts`).
- **Remaining before submission:**
  1. Fix the **High** priority UI/a11y items listed above (optional if Codex prefers to land them together).
  2. Decide whether to integrate or keep [AuditTimeline.tsx](file:///c:/company_assignment/SDE%20Intern%20-%20EDMO/src/components/audit/AuditTimeline.tsx) as a standalone reusable component (currently `History.tsx` uses `AuditLogDrawer`).
  3. Commit and push to GitHub (confirm `.env` stays untracked/ignored).
  4. Run final `npm run build`, deploy to **Vercel**, set env vars (`DATABASE_URL`, `DIRECT_URL`, `AUTH_SECRET`, `MARKETING_PASSWORD`, `ADMISSIONS_PASSWORD`, optional `LLM_API_KEY`), and smoke-test both `marketing@example.edu` and `advisor@example.edu` live.

---

## Unverified Items (Static Review Only)

Because this QA pass prohibited running builds, editing app code, accessing `.env`, or creating campaigns, the following **could not be verified** and should be checked manually in a real browser (DevTools responsive mode at `360×740` and `768×1024`):

- Actual horizontal overflow (`scrollWidth <= clientWidth`) on every screen state (`Dashboard`, `BriefForm`, `Options`, `Review`, `Launch` receipt).
- Real mobile browser virtual keyboard behavior with `PlannerChatPanel` and `datetime-local` native picker rendering on iOS Safari / Android Chrome.
- Computed WCAG AA color contrast ratios on all badges, muted slate labels (`text-slate-400` / `text-slate-500`), and focus outlines against white/slate backgrounds.
- Live screen-reader announcements (NVDA / VoiceOver) for `role="alert"`, `role="status"`, `aria-live="polite"`, `CampaignStepper`, and SVG donut chart slices.
- Runtime keyboard navigation flow (`Tab`, `Shift+Tab`, `Escape`) inside `LaunchConfirmationModal`, `AuditLogDrawer`, and `PlannerChatPanel`.
- End-to-end API behavior for `marketing@example.edu` and `advisor@example.edu` (403/Access Denied) in the deployed environment.
