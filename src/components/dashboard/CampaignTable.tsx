"use client";

import { useMemo, useState } from "react";
import {
  deriveCampaignStatus,
  filterCampaigns,
  formatEventDate,
  formatUsd,
  getCampaignTotals,
  type CampaignLifecycleStatus,
  type CampaignStatusFilter,
  type DashboardCampaign,
} from "./metrics";

export interface CampaignTableProps {
  campaigns: DashboardCampaign[];
  onOpenCampaign: (campaignId: string) => void;
  onCreateCampaign: () => void;
}

const STATUS_FILTERS: { value: CampaignStatusFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "PROPOSED", label: "Proposed" },
  { value: "APPROVED", label: "In review" },
  { value: "LAUNCHED", label: "Launched" },
];

const STATUS_BADGE: Record<CampaignLifecycleStatus, { label: string; className: string }> = {
  DRAFT: {
    label: "Draft",
    className: "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
  },
  PROPOSED: {
    label: "Proposed",
    className: "bg-sky-50 text-sky-800 ring-1 ring-sky-200",
  },
  APPROVED: {
    label: "In review",
    className: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
  },
  LAUNCHED: {
    label: "Launched",
    className: "bg-teal-50 text-teal-800 ring-1 ring-teal-200",
  },
};

export function CampaignTable({
  campaigns,
  onOpenCampaign,
  onCreateCampaign,
}: CampaignTableProps) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<CampaignStatusFilter>("ALL");

  const filtered = useMemo(
    () => filterCampaigns(campaigns, query, statusFilter),
    [campaigns, query, statusFilter]
  );

  const hasActiveFilters = query.trim().length > 0 || statusFilter !== "ALL";

  return (
    <section
      aria-labelledby="campaign-table-heading"
      className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white shadow-xs"
    >
      <header className="flex flex-col gap-4 border-b border-slate-200 px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-teal-700">
              All Campaigns
            </p>
            <h2
              id="campaign-table-heading"
              className="mt-0.5 text-base font-semibold tracking-tight text-slate-900"
            >
              Event Campaigns
            </h2>
          </div>
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium tabular-nums text-slate-600">
            {filtered.length} of {campaigns.length}
          </span>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400"
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" className="h-4 w-4">
                <circle cx="9" cy="9" r="5.75" />
                <path strokeLinecap="round" d="m13.5 13.5 3.25 3.25" />
              </svg>
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search campaigns..."
              aria-label="Search campaigns"
              className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <div
            role="group"
            aria-label="Filter campaigns by status"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
          >
            {STATUS_FILTERS.map((item) => {
              const active = statusFilter === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setStatusFilter(item.value)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition-all ${
                    active
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {campaigns.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-14 text-center">
          <div
            aria-hidden="true"
            className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 ring-1 ring-teal-200/70"
          >
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10 4.5v11M4.5 10h11" />
            </svg>
          </div>
          <p className="text-sm font-semibold text-slate-900">No campaigns yet</p>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
            Create your first Connected University event brief to generate channel recommendations and ad drafts.
          </p>
          <button
            type="button"
            onClick={onCreateCampaign}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-teal-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
          >
            New Campaign
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
          <p className="text-sm font-semibold text-slate-900">No matching campaigns</p>
          <p className="mt-1 text-xs text-slate-500">
            Try adjusting your search term or status filter.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setStatusFilter("ALL");
              }}
              className="mt-3 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-6 py-3">Campaign</th>
                  <th className="px-4 py-3">Event Date</th>
                  <th className="px-4 py-3">Budget</th>
                  <th className="px-4 py-3">Registrations</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((campaign) => {
                  const status = deriveCampaignStatus(campaign);
                  const badge = STATUS_BADGE[status];
                  const { spend, registrations } = getCampaignTotals(campaign);

                  return (
                    <tr
                      key={campaign.id}
                      className="group transition-colors hover:bg-slate-50/80"
                    >
                      <td className="max-w-[260px] px-6 py-4">
                        <p className="truncate font-semibold text-slate-900">
                          {campaign.title}
                        </p>
                        {(campaign.program || campaign.eventType) && (
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            {[campaign.program, campaign.eventType].filter(Boolean).join(" · ")}
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-xs text-slate-600">
                        {formatEventDate(campaign.startsAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-xs tabular-nums">
                        <p className="font-semibold text-slate-900">{formatUsd(spend)}</p>
                        <p className="text-[11px] text-slate-500">
                          of {formatUsd(campaign.paidBudgetCents)}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-xs tabular-nums">
                        <p className="font-semibold text-slate-900">
                          {registrations} / {campaign.registrationGoal}
                        </p>
                        <p className="text-[11px] text-slate-500">estimated vs goal</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenCampaign(campaign.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-teal-800 shadow-xs transition-colors hover:border-teal-600 hover:bg-teal-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                        >
                          Open
                          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" className="h-3 w-3">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 3.5 10.5 8 6 12.5" />
                          </svg>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card List */}
          <ul className="divide-y divide-slate-100 lg:hidden">
            {filtered.map((campaign) => {
              const status = deriveCampaignStatus(campaign);
              const badge = STATUS_BADGE[status];
              const { spend, registrations } = getCampaignTotals(campaign);

              return (
                <li key={campaign.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">{campaign.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {formatEventDate(campaign.startsAt)}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-4 text-xs tabular-nums">
                    <div>
                      <span className="text-slate-500">Budget: </span>
                      <span className="font-semibold text-slate-900">{formatUsd(spend)}</span>
                      <span className="text-slate-400"> / {formatUsd(campaign.paidBudgetCents)}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Goal: </span>
                      <span className="font-semibold text-slate-900">
                        {registrations}/{campaign.registrationGoal}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenCampaign(campaign.id)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-teal-800 transition-colors hover:border-teal-600 hover:bg-teal-50"
                  >
                    Open campaign
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

export default CampaignTable;
