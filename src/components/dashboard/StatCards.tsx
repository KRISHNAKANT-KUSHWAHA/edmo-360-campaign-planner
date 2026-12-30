"use client";

import { formatUsd, type DashboardStats } from "./metrics";

export interface StatCardsProps {
  stats: DashboardStats;
}

export function StatCards({ stats }: StatCardsProps) {
  const progressBarWidth = Math.min(Math.max(stats.goalProgressPercent, 0), 100);
  const budgetShare =
    stats.totalPlannedBudgetCents > 0
      ? Math.round((stats.selectedBudgetCents / stats.totalPlannedBudgetCents) * 100)
      : 0;

  return (
    <section
      aria-label="Campaign key metrics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {/* Total Campaigns */}
      <article className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all duration-150 hover:border-slate-300 hover:shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium text-slate-500">Total campaigns</p>
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors group-hover:bg-teal-50 group-hover:text-teal-700"
          >
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-4">
              <rect x="3" y="3" width="6" height="6" rx="1.2" />
              <rect x="11" y="3" width="6" height="6" rx="1.2" />
              <rect x="3" y="11" width="6" height="6" rx="1.2" />
              <rect x="11" y="11" width="6" height="6" rx="1.2" />
            </svg>
          </span>
        </div>
        <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums text-slate-900">
          {stats.totalCampaigns}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {stats.totalCampaigns === 0
            ? "Create your first brief to begin"
            : "Active & archived event briefs"}
        </p>
      </article>

      {/* Pending Approvals */}
      <article className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all duration-150 hover:border-slate-300 hover:shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium text-slate-500">Pending approvals</p>
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700 ring-1 ring-amber-200/70"
          >
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-4">
              <circle cx="10" cy="10" r="7" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 6.5V10l2.25 1.5" />
            </svg>
          </span>
        </div>
        <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums text-slate-900">
          {stats.pendingApprovals}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          {stats.pendingApprovals > 0
            ? "Awaiting plan or asset sign-off"
            : "All campaigns up to date"}
        </p>
      </article>

      {/* Launched Campaigns */}
      <article className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all duration-150 hover:border-slate-300 hover:shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium text-slate-500">Launched campaigns</p>
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700 ring-1 ring-teal-200/70"
          >
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 15.5 10 3l5.5 12.5L10 12.75 4.5 15.5Z" />
            </svg>
          </span>
        </div>
        <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums text-slate-900">
          {stats.launchedCampaigns}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Simulated live with locked receipts
        </p>
      </article>

      {/* Selected Marketing Budget */}
      <article className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all duration-150 hover:border-slate-300 hover:shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium text-slate-500">Selected marketing budget</p>
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors group-hover:bg-teal-50 group-hover:text-teal-700"
          >
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-4">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 3v14M13.25 6.25c0-1.1-1.45-2-3.25-2s-3.25.9-3.25 2 1.45 1.85 3.25 2 3.25.9 3.25 2-1.45 2-3.25 2-3.25-.9-3.25-2" />
            </svg>
          </span>
        </div>
        <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums text-slate-900">
          {formatUsd(stats.selectedBudgetCents)}
        </p>
        <p className="mt-1 text-xs text-slate-500 tabular-nums">
          {stats.totalPlannedBudgetCents > 0
            ? `${budgetShare}% of ${formatUsd(stats.totalPlannedBudgetCents)} planned`
            : "No paid budget allocated yet"}
        </p>
      </article>

      {/* Estimated Registrations */}
      <article className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all duration-150 hover:border-slate-300 hover:shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium text-slate-500">Estimated registrations</p>
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors group-hover:bg-teal-50 group-hover:text-teal-700"
          >
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-4">
              <circle cx="8" cy="7" r="2.75" />
              <path strokeLinecap="round" d="M3.25 15.75a4.75 4.75 0 0 1 9.5 0" />
              <path strokeLinecap="round" d="M13.25 6.5a2.25 2.25 0 0 1 0 4.5M14.75 13.5a3.5 3.5 0 0 1 2 2.25" />
            </svg>
          </span>
        </div>
        <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums text-slate-900">
          {stats.estimatedRegistrations.toLocaleString("en-US")}
        </p>
        <p className="mt-1 text-xs text-slate-500 tabular-nums">
          {stats.totalRegistrationGoal > 0
            ? `Goal: ${stats.totalRegistrationGoal.toLocaleString("en-US")} total`
            : "Based on selected channel CPR"}
        </p>
      </article>

      {/* Registration Goal Progress */}
      <article className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all duration-150 hover:border-slate-300 hover:shadow-sm">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium text-slate-500">Registration goal progress</p>
          <span className="inline-flex items-center rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-teal-800 ring-1 ring-teal-600/15">
            {stats.goalProgressPercent}%
          </span>
        </div>
        <p className="mt-3 text-3xl font-semibold tracking-tight tabular-nums text-slate-900">
          {stats.totalRegistrationGoal > 0
            ? `${stats.estimatedRegistrations.toLocaleString("en-US")} / ${stats.totalRegistrationGoal.toLocaleString("en-US")}`
            : "0%"}
        </p>
        <div
          role="progressbar"
          aria-label="Registration goal progress"
          aria-valuenow={progressBarWidth}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100"
        >
          <div
            className="h-full rounded-full bg-teal-700 transition-all duration-300 ease-out"
            style={{ width: `${progressBarWidth}%` }}
          />
        </div>
      </article>
    </section>
  );
}

export default StatCards;
