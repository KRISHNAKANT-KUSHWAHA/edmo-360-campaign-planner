"use client";

import { useMemo } from "react";
import { BudgetDistribution } from "./BudgetDistribution";
import { CampaignTable } from "./CampaignTable";
import { DashboardSkeleton } from "./DashboardSkeleton";
import { StatCards } from "./StatCards";
import {
  computeBudgetDistribution,
  computeDashboardStats,
  type DashboardCampaign,
} from "./metrics";

export type { DashboardCampaign };

export interface CampaignDashboardProps {
  campaigns: DashboardCampaign[];
  onCreateCampaign: () => void;
  onOpenCampaign: (campaignId: string) => void;
  loading?: boolean;
  heading?: string;
  subheading?: string;
}

export function CampaignDashboard({
  campaigns,
  onCreateCampaign,
  onOpenCampaign,
  loading = false,
  heading = "Campaign Overview",
  subheading = "Monitor budgets, projected registrations, approvals, and simulated launches across Connected University.",
}: CampaignDashboardProps) {
  const stats = useMemo(() => computeDashboardStats(campaigns), [campaigns]);
  const distribution = useMemo(
    () => computeBudgetDistribution(campaigns),
    [campaigns]
  );

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-teal-700">
            Connected University · EDMO 360
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            {heading}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-600">
            {subheading}
          </p>
        </div>

        <button
          type="button"
          onClick={onCreateCampaign}
          className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:bg-teal-800 hover:shadow active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 sm:w-auto"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="h-4 w-4"
          >
            <path strokeLinecap="round" d="M8 3.25v9.5M3.25 8h9.5" />
          </svg>
          New Campaign
        </button>
      </header>

      {/* KPI Summary Cards */}
      <StatCards stats={stats} />

      {/* Distribution Chart + Campaign Table */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-4">
          <BudgetDistribution
            totalBudgetCents={distribution.totalBudgetCents}
            slices={distribution.slices}
          />
        </div>
        <div className="xl:col-span-8">
          <CampaignTable
            campaigns={campaigns}
            onOpenCampaign={onOpenCampaign}
            onCreateCampaign={onCreateCampaign}
          />
        </div>
      </div>
    </div>
  );
}

export default CampaignDashboard;
