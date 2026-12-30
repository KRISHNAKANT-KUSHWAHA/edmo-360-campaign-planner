"use client";

import { useState } from "react";

export type AssetKind = "AD" | "LANDING_PAGE" | "REGISTRATION_FORM";
export type Channel = "GOOGLE_SEARCH" | "META" | "LINKEDIN" | "RETARGETING";

export interface AdContent {
  headline: string;
  description: string;
}

export interface LandingPageContent {
  heading: string;
  body: string;
  cta: string;
}

export interface FormFieldDef {
  key: string;
  type: "text" | "email" | "tel" | "select" | "checkbox";
  label: string;
  required: boolean;
  defaultChecked?: boolean;
}

export interface RegistrationFormContent {
  title: string;
  fields: FormFieldDef[];
}

export type AssetContent =
  | AdContent
  | LandingPageContent
  | RegistrationFormContent;

export interface AssetReviewCardProps {
  id: string;
  kind: AssetKind;
  channel: Channel | null;
  content: AssetContent;
  revision: number;
  approvedRevision: number | null;
  approvedAt: string | null;
  validationErrors?: string[];
  readOnly?: boolean;
  onDirty?: (id:string)=>void;
  onSave: (assetId: string, content: AssetContent) => Promise<void>;
  onRegenerate: (assetId: string) => Promise<void>;
  onApprove: (assetId: string) => Promise<void>;
}

const CHANNEL_LABELS: Record<Channel, string> = {
  GOOGLE_SEARCH: "Google Search",
  META: "Meta",
  LINKEDIN: "LinkedIn",
  RETARGETING: "Retargeting",
};

const CHANNEL_LIMITS: Record<Channel, { headline: number; description: number }> = {
  GOOGLE_SEARCH: { headline: 30, description: 90 },
  META: { headline: 40, description: 125 },
  LINKEDIN: { headline: 70, description: 150 },
  RETARGETING: { headline: 40, description: 125 },
};

function countCodePoints(text: string): number {
  return Array.from(text).length;
}

function getAssetTitle(kind: AssetKind, channel: Channel | null): string {
  if (kind === "LANDING_PAGE") return "Landing Page";
  if (kind === "REGISTRATION_FORM") return "Registration Form";
  return channel ? `${CHANNEL_LABELS[channel]} Ad` : "Ad Copy";
}

function CharCountBadge({ count, limit }: { count: number; limit: number }) {
  const over = count > limit;
  return (
    <span
      className={`text-xs font-medium tabular-nums ${
        over ? "text-rose-600" : "text-slate-500"
      }`}
    >
      {count}/{limit}
    </span>
  );
}

export function AssetReviewCard({
  id,
  kind,
  channel,
  content,
  revision,
  approvedRevision,
  approvedAt,
  validationErrors = [],
  readOnly = false, onDirty,
  onSave,
  onRegenerate,
  onApprove,
}: AssetReviewCardProps) {
  const [draft, setDraft] = useState<AssetContent>(content);
  const [dirty, setDirty] = useState(false);
  const [busyAction, setBusyAction] = useState<"save" | "regen" | "approve" | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const isApproved = !dirty && approvedRevision !== null && approvedRevision === revision;
  const isStale = approvedRevision !== null && approvedRevision < revision;
  const busy = busyAction !== null;
  const hasErrors = validationErrors.length > 0;

  const statusBadge = isApproved ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800 ring-1 ring-teal-600/20">
      <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" className="h-3 w-3">
        <path
          fillRule="evenodd"
          d="M12.416 3.376a.75.75 0 0 1 .208 1.04l-5 7.5a.75.75 0 0 1-1.154.114l-3-3a.75.75 0 0 1 1.06-1.06l2.353 2.353 4.493-6.74a.75.75 0 0 1 1.04-.207Z"
          clipRule="evenodd"
        />
      </svg>
      Approved (v{approvedRevision})
    </span>
  ) : isStale ? (
    <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-600/20">
      Re-approval required
    </span>
  ) : (
    <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
      Needs review
    </span>
  );

  const runAction = async (
    action: "save" | "regen" | "approve",
    fn: () => Promise<void>
  ) => {
    if (busy || readOnly) return;
    setActionError(null);
    setBusyAction(action);
    try {
      await fn();
      if (action === "save" || action === "regen") {
        setDirty(false);
      }
    } catch (err) {
      setActionError(
        err instanceof Error && err.message.trim()
          ? err.message
          : "Action failed. Please try again."
      );
    } finally {
      setBusyAction(null);
    }
  };

  const adLimits = kind === "AD" && channel ? CHANNEL_LIMITS[channel] : null;
  const inputClass =
    "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs transition-colors focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

  return (
    <article className="rounded-2xl border border-slate-200 bg-white shadow-xs transition-shadow hover:shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <h3 className="text-sm font-semibold text-slate-900">
            {getAssetTitle(kind, channel)}
          </h3>
          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600">
            rev {revision}
          </span>
        </div>
        {statusBadge}
      </header>

      <div className="space-y-4 px-5 py-4">
        {hasErrors && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
          >
            <p className="font-semibold">Compliance issues must be resolved before approval:</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              {validationErrors.map((msg, idx) => (
                <li key={idx}>{msg}</li>
              ))}
            </ul>
          </div>
        )}

        {actionError && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-800"
          >
            {actionError}
          </div>
        )}

        {kind === "AD" && adLimits && "headline" in draft && (
          <div className="space-y-3">
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor={`${id}-headline`} className="text-xs font-medium text-slate-700">
                  Headline
                </label>
                <CharCountBadge
                  count={countCodePoints(draft.headline)}
                  limit={adLimits.headline}
                />
              </div>
              <input
                id={`${id}-headline`}
                type="text"
                disabled={busy || readOnly}
                value={draft.headline}
                onChange={(e) => {
                  setDraft({ ...draft, headline: e.target.value });
                  setDirty(true); onDirty?.(id);
                }}
                className={inputClass}
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor={`${id}-description`} className="text-xs font-medium text-slate-700">
                  Description
                </label>
                <CharCountBadge
                  count={countCodePoints(draft.description)}
                  limit={adLimits.description}
                />
              </div>
              <textarea
                id={`${id}-description`}
                rows={3}
                disabled={busy || readOnly}
                value={draft.description}
                onChange={(e) => {
                  setDraft({ ...draft, description: e.target.value });
                  setDirty(true); onDirty?.(id);
                }}
                className={inputClass}
              />
            </div>
          </div>
        )}

        {kind === "LANDING_PAGE" && "heading" in draft && (
          <div className="space-y-3">
            <div>
              <label htmlFor={`${id}-heading`} className="mb-1 block text-xs font-medium text-slate-700">
                Page Heading
              </label>
              <input
                id={`${id}-heading`}
                type="text"
                disabled={busy || readOnly}
                value={draft.heading}
                onChange={(e) => {
                  setDraft({ ...draft, heading: e.target.value });
                  setDirty(true); onDirty?.(id);
                }}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor={`${id}-body`} className="mb-1 block text-xs font-medium text-slate-700">
                Body Copy
              </label>
              <textarea
                id={`${id}-body`}
                rows={4}
                disabled={busy || readOnly}
                value={draft.body}
                onChange={(e) => {
                  setDraft({ ...draft, body: e.target.value });
                  setDirty(true); onDirty?.(id);
                }}
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor={`${id}-cta`} className="mb-1 block text-xs font-medium text-slate-700">
                Call to Action
              </label>
              <input
                id={`${id}-cta`}
                type="text"
                disabled={busy || readOnly}
                value={draft.cta}
                onChange={(e) => {
                  setDraft({ ...draft, cta: e.target.value });
                  setDirty(true); onDirty?.(id);
                }}
                className={inputClass}
              />
            </div>
          </div>
        )}

        {kind === "REGISTRATION_FORM" && "fields" in draft && (
          <div className="space-y-3">
            <div>
              <label htmlFor={`${id}-form-title`} className="mb-1 block text-xs font-medium text-slate-700">
                Form Title
              </label>
              <input
                id={`${id}-form-title`}
                type="text"
                disabled={busy || readOnly}
                value={draft.title}
                onChange={(e) => {
                  setDraft({ ...draft, title: e.target.value });
                  setDirty(true); onDirty?.(id);
                }}
                className={inputClass}
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-700">Form Fields</p>
              <ul className="space-y-2">
                {draft.fields.map((field, index) => (
                  <li
                    key={field.key}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2"
                  >
                    <div className="min-w-0 flex-1">
                      <input
                        type="text"
                        aria-label={`Label for ${field.key}`}
                        disabled={busy || readOnly}
                        value={field.label}
                        onChange={(e) => {
                          const nextFields = draft.fields.map((f, i) =>
                            i === index ? { ...f, label: e.target.value } : f
                          );
                          setDraft({ ...draft, fields: nextFields });
                          setDirty(true); onDirty?.(id);
                        }}
                        className="w-full rounded border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:bg-slate-100"
                      />
                    </div>
                    <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500">
                      <span className="rounded bg-white px-1.5 py-0.5 ring-1 ring-slate-200">
                        {field.type}
                      </span>
                      {field.required && (
                        <span className="text-teal-700">Required</span>
                      )}
                      {field.key === "emailConsent" && (
                        <span
                          className={`rounded px-1.5 py-0.5 ${
                            field.defaultChecked
                              ? "bg-rose-100 text-rose-700"
                              : "bg-teal-100 text-teal-800"
                          }`}
                        >
                          {field.defaultChecked ? "Prechecked (invalid)" : "Unchecked default"}
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3">
        <p className="text-[11px] text-slate-500">
          {approvedAt && isApproved
            ? `Approved ${new Date(approvedAt).toLocaleString()}`
            : dirty
              ? "Unsaved edits"
              : "Up to date"}
        </p>

        {!readOnly && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy}
              hidden={!dirty}
              className="rounded px-3 py-2 text-xs text-slate-700 underline"
              onClick={()=>{setDraft(content);setDirty(false);setActionError(null);onDirty?.("");}}
            >Discard edits</button>
            <button type="button" disabled={busy}
              onClick={() => { if (confirm("Replace this draft and clear any approval?")) runAction("regen", () => onRegenerate(id)); }}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busyAction === "regen" ? "Regenerating..." : "Regenerate"}
            </button>

            <button
              type="button"
              disabled={busy || !dirty}
              onClick={() => runAction("save", () => onSave(id, draft))}
              className="rounded-lg border border-teal-700/30 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busyAction === "save" ? "Saving..." : "Save edits"}
            </button>

            <button
              type="button"
              disabled={busy || dirty || isApproved || hasErrors}
              onClick={() => runAction("approve", () => onApprove(id))}
              className="rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-teal-700/50"
            >
              {busyAction === "approve"
                ? "Approving..."
                : isApproved
                  ? "Approved"
                  : "Approve"}
            </button>
          </div>
        )}
      </footer>
    </article>
  );
}

export default AssetReviewCard;
