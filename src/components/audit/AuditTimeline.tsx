"use client";

import { useState, type ReactNode } from "react";

export type AuditRole = "MARKETING" | "ADMISSIONS";

export type AuditAction =
  | "BRIEF_CREATED"
  | "BRIEF_EDITED"
  | "PLAN_GENERATED"
  | "OPTION_EDITED"
  | "PLAN_APPROVED"
  | "ASSET_GENERATED"
  | "ASSET_EDITED"
  | "ASSET_REGENERATED"
  | "ASSET_APPROVED"
  | "LAUNCHED";

export interface AuditTimelineActor {
  email: string;
  role: AuditRole;
  name?: string | null;
}

export interface AuditTimelineEvent {
  /** Serialized AuditLog.id (BigInt -> string in API responses). */
  id: string;
  briefId: string;
  actorId: string;
  actor?: AuditTimelineActor | null;
  action: AuditAction;
  target: string;
  version: number;
  details: unknown;
  occurredAt: string | Date;
}

export interface AuditTimelineProps {
  events: AuditTimelineEvent[];
  title?: string;
  emptyMessage?: string;
  className?: string;
}

interface ActionMeta {
  label: string;
  description: (target: string) => string;
  nodeClass: string;
  badgeClass: string;
  icon: ReactNode;
}

function formatTarget(target: string): string {
  const normalized = target.trim();
  if (!normalized) return "campaign";
  const upper = normalized.toUpperCase();
  if (upper === "GOOGLE_SEARCH") return "Google Search";
  if (upper === "META") return "Meta";
  if (upper === "LINKEDIN") return "LinkedIn";
  if (upper === "RETARGETING") return "Retargeting";
  if (upper === "BRIEF" || upper === "PLAN") return normalized.toLowerCase();
  if (normalized.length > 20) return `asset ${normalized.slice(0, 8)}…`;
  return normalized.replaceAll("_", " ").toLowerCase();
}

function getActionMeta(action: AuditAction): ActionMeta {
  switch (action) {
    case "LAUNCHED":
      return {
        label: "Launched",
        description: () => "Completed simulated campaign launch and locked all assets.",
        nodeClass: "bg-teal-700 text-white ring-4 ring-teal-50",
        badgeClass: "bg-teal-700 text-white",
        icon: (
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-3.5 w-3.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.5 12.5 8 2l4.5 10.5L8 10.25 3.5 12.5Z" />
          </svg>
        ),
      };
    case "PLAN_APPROVED":
      return {
        label: "Plan approved",
        description: () => "Approved channel plan and locked budget selections.",
        nodeClass: "bg-teal-50 text-teal-700 ring-1 ring-teal-300",
        badgeClass: "bg-teal-50 text-teal-800 ring-1 ring-teal-600/20",
        icon: (
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5">
            <path
              fillRule="evenodd"
              d="M12.416 3.376a.75.75 0 0 1 .208 1.04l-5 7.5a.75.75 0 0 1-1.154.114l-3-3a.75.75 0 0 1 1.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 0 1 1.04-.207Z"
              clipRule="evenodd"
            />
          </svg>
        ),
      };
    case "ASSET_APPROVED":
      return {
        label: "Asset approved",
        description: (target) => `Approved ${formatTarget(target)} after compliance checks.`,
        nodeClass: "bg-teal-50 text-teal-700 ring-1 ring-teal-300",
        badgeClass: "bg-teal-50 text-teal-800 ring-1 ring-teal-600/20",
        icon: (
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" className="h-3.5 w-3.5">
            <path
              fillRule="evenodd"
              d="M12.416 3.376a.75.75 0 0 1 .208 1.04l-5 7.5a.75.75 0 0 1-1.154.114l-3-3a.75.75 0 0 1 1.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 0 1 1.04-.207Z"
              clipRule="evenodd"
            />
          </svg>
        ),
      };
    case "BRIEF_EDITED":
      return {
        label: "Brief edited",
        description: () => "Updated event brief details.",
        nodeClass: "bg-amber-50 text-amber-700 ring-1 ring-amber-300",
        badgeClass: "bg-amber-50 text-amber-800 ring-1 ring-amber-600/20",
        icon: (
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-3.5 w-3.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="m10.75 2.75 2.5 2.5L5.5 13H3v-2.5l7.75-7.75Z" />
          </svg>
        ),
      };
    case "OPTION_EDITED":
      return {
        label: "Option edited",
        description: (target) => `Updated selection or budget for ${formatTarget(target)}.`,
        nodeClass: "bg-amber-50 text-amber-700 ring-1 ring-amber-300",
        badgeClass: "bg-amber-50 text-amber-800 ring-1 ring-amber-600/20",
        icon: (
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-3.5 w-3.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="m10.75 2.75 2.5 2.5L5.5 13H3v-2.5l7.75-7.75Z" />
          </svg>
        ),
      };
    case "ASSET_EDITED":
      return {
        label: "Asset edited",
        description: (target) => `Edited ${formatTarget(target)} and cleared prior approval.`,
        nodeClass: "bg-amber-50 text-amber-700 ring-1 ring-amber-300",
        badgeClass: "bg-amber-50 text-amber-800 ring-1 ring-amber-600/20",
        icon: (
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-3.5 w-3.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="m10.75 2.75 2.5 2.5L5.5 13H3v-2.5l7.75-7.75Z" />
          </svg>
        ),
      };
    case "ASSET_REGENERATED":
      return {
        label: "Regenerated",
        description: (target) => `Regenerated ${formatTarget(target)} and reset approval state.`,
        nodeClass: "bg-sky-50 text-sky-700 ring-1 ring-sky-300",
        badgeClass: "bg-sky-50 text-sky-800 ring-1 ring-sky-600/20",
        icon: (
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-3.5 w-3.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 8a5 5 0 1 1-1.46-3.54M13 3v3h-3" />
          </svg>
        ),
      };
    case "BRIEF_CREATED":
      return {
        label: "Brief created",
        description: () => "Created a new campaign event brief.",
        nodeClass: "bg-slate-100 text-slate-600 ring-1 ring-slate-300",
        badgeClass: "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
        icon: (
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-3.5 w-3.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.25 2.5h5l2.5 2.5v8.5h-7.5v-11Z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 6.5v4M6 8.5h4" />
          </svg>
        ),
      };
    case "PLAN_GENERATED":
      return {
        label: "Plan generated",
        description: () => "Generated recommended paid campaign options from the brief.",
        nodeClass: "bg-slate-100 text-slate-600 ring-1 ring-slate-300",
        badgeClass: "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
        icon: (
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-3.5 w-3.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 2.25v2.25M8 11.5v2.25M2.25 8H4.5M11.5 8h2.25M4 4l1.6 1.6M10.4 10.4 12 12M12 4l-1.6 1.6M5.6 10.4 4 12" />
          </svg>
        ),
      };
    case "ASSET_GENERATED":
      return {
        label: "Asset generated",
        description: (target) => `Generated initial draft for ${formatTarget(target)}.`,
        nodeClass: "bg-slate-100 text-slate-600 ring-1 ring-slate-300",
        badgeClass: "bg-slate-100 text-slate-700 ring-1 ring-slate-200",
        icon: (
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-3.5 w-3.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 2.25v2.25M8 11.5v2.25M2.25 8H4.5M11.5 8h2.25M4 4l1.6 1.6M10.4 10.4 12 12M12 4l-1.6 1.6M5.6 10.4 4 12" />
          </svg>
        ),
      };
  }
}

function getActorDisplayName(event: AuditTimelineEvent): string {
  const actor = event.actor;
  if (actor?.name && actor.name.trim()) return actor.name.trim();
  if (actor?.email && actor.email.trim()) return actor.email.trim();
  return `User ${event.actorId.slice(0, 8)}…`;
}

function formatRole(role?: AuditRole): string {
  if (role === "MARKETING") return "Marketing";
  if (role === "ADMISSIONS") return "Admissions";
  return "Unknown role";
}

function formatTimestamp(input: string | Date): { iso: string; display: string } {
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    return { iso: "", display: "Invalid date" };
  }
  return {
    iso: date.toISOString(),
    display: new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(date),
  };
}

function hasDetails(details: unknown): boolean {
  if (details === null || details === undefined) return false;
  if (typeof details === "object" && !Array.isArray(details)) {
    return Object.keys(details as Record<string, unknown>).length > 0;
  }
  return true;
}

export function AuditTimeline({
  events,
  title = "Audit Timeline",
  emptyMessage = "No campaign activity has been recorded yet. Brief edits, approvals, regenerations, and launches will appear here.",
  className = "",
}: AuditTimelineProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleExpanded = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      aria-label={title}
      className={`rounded-2xl border border-slate-200 bg-white shadow-xs ${className}`.trim()}
    >
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4 sm:px-6">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-teal-700">
            Compliance &amp; History
          </p>
          <h2 className="mt-0.5 text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
            {title}
          </h2>
        </div>
        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium tabular-nums text-slate-700">
          {events.length} {events.length === 1 ? "event" : "events"}
        </span>
      </header>

      <div className="px-5 py-6 sm:px-6">
        {events.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-12 text-center">
            <div
              aria-hidden="true"
              className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-400 shadow-xs ring-1 ring-slate-200"
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-5 w-5">
                <circle cx="10" cy="10" r="7" />
                <path strokeLinecap="round" strokeLinejoin="round" d="M10 6.5V10l2.25 1.5" />
              </svg>
            </div>
            <p className="text-sm font-semibold text-slate-800">No activity yet</p>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
              {emptyMessage}
            </p>
          </div>
        ) : (
          <ol className="relative space-y-5">
            {events.map((event, index) => {
              const meta = getActionMeta(event.action);
              const { iso, display } = formatTimestamp(event.occurredAt);
              const actorName = getActorDisplayName(event);
              const roleLabel = formatRole(event.actor?.role);
              const isExpanded = Boolean(expandedIds[event.id]);
              const showDetailsToggle = hasDetails(event.details);
              const isLast = index === events.length - 1;

              return (
                <li key={event.id} className="relative flex gap-3.5 sm:gap-4">
                  {/* Connecting vertical rail */}
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className="absolute top-8 bottom-[-20px] left-[15px] w-px bg-slate-200"
                    />
                  )}

                  {/* Color-coded event icon node */}
                  <div
                    className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${meta.nodeClass}`}
                  >
                    {meta.icon}
                  </div>

                  {/* Event content card */}
                  <div className="min-w-0 flex-1 rounded-xl border border-slate-200/90 bg-slate-50/40 p-3.5 transition-colors duration-150 hover:border-slate-300 hover:bg-slate-50 sm:p-4">
                    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600 ring-1 ring-slate-200">
                          v{event.version}
                        </span>
                      </div>

                      <time
                        dateTime={iso || undefined}
                        className="shrink-0 text-[11px] font-medium tabular-nums text-slate-500"
                      >
                        {display}
                      </time>
                    </div>

                    <p className="mt-2 text-sm text-slate-800 leading-snug">
                      {meta.description(event.target)}
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        <span className="font-medium text-slate-900 break-all sm:break-normal">
                          {actorName}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                            event.actor?.role === "MARKETING"
                              ? "bg-teal-50 text-teal-800 ring-1 ring-teal-600/15"
                              : "bg-slate-200/70 text-slate-700"
                          }`}
                        >
                          {roleLabel}
                        </span>
                      </div>

                      {showDetailsToggle && (
                        <button
                          type="button"
                          onClick={() => toggleExpanded(event.id)}
                          aria-expanded={isExpanded}
                          aria-controls={`audit-details-${event.id}`}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-teal-700 transition-colors hover:bg-teal-50 hover:text-teal-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                        >
                          {isExpanded ? "Hide details" : "View details"}
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 16 16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.75"
                            className={`h-3 w-3 transition-transform duration-150 ${
                              isExpanded ? "rotate-180" : ""
                            }`}
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" d="m4 6 4 4 4-4" />
                          </svg>
                        </button>
                      )}
                    </div>

                    {showDetailsToggle && isExpanded && (
                      <div
                        id={`audit-details-${event.id}`}
                        className="mt-3 overflow-hidden rounded-lg border border-slate-200 bg-slate-900"
                      >
                        <div className="flex items-center justify-between border-b border-slate-800 px-3 py-1.5 text-[10px] font-medium uppercase tracking-wider text-slate-400">
                          <span>Event payload</span>
                          <span className="font-mono normal-case text-slate-300">
                            target: {event.target}
                          </span>
                        </div>
                        <pre className="max-h-56 overflow-auto p-3 font-mono text-[11px] leading-relaxed text-slate-100">
                          {JSON.stringify(event.details, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}

export default AuditTimeline;
