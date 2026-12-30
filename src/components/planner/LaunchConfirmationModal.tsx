"use client";

import { useEffect, useRef, useState } from "react";

export interface LaunchSummaryItem {
  label: string;
  budgetCents?: number;
  estimatedRegistrations?: number;
  status: string;
}

export interface LaunchConfirmationModalProps {
  open: boolean;
  campaignTitle: string;
  totalBudgetCents: number;
  totalEstimatedRegistrations: number;
  items: LaunchSummaryItem[];
  onCancel: () => void;
  onConfirmLaunch: () => Promise<void>;
}

function formatUsd(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

export function LaunchConfirmationModal({
  open,
  campaignTitle,
  totalBudgetCents,
  totalEstimatedRegistrations,
  items,
  onCancel,
  onConfirmLaunch,
}: LaunchConfirmationModalProps) {
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const confirmButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) {
      setChecked(false);
      setError(null);
      return;
    }

    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, [open]);

  if (!open) return null;

  const handleConfirm = async () => {
    if (!checked || busy) return;
    setBusy(true);
    setError(null);
    try {
      await onConfirmLaunch();
    } catch (err) {
      setError(
        err instanceof Error && err.message.trim()
          ? err.message
          : "Could not launch campaign. Please verify all assets are approved and try again."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog ref={dialogRef} onCancel={e=>{e.preventDefault();if(!busy) onCancel();}}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl bg-white backdrop:bg-slate-900/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="launch-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onCancel();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        <header className="flex items-start justify-between gap-3 border-b border-slate-200 px-6 py-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-teal-700">
              Final Confirmation
            </p>
            <h2
              id="launch-modal-title"
              className="mt-1 text-lg font-semibold text-slate-900"
            >
              Launch campaign (simulated)
            </h2>
            <p className="mt-1 text-sm text-slate-600">{campaignTitle}</p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label="Close launch dialog"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
              <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
            </svg>
          </button>
        </header>

        <div className="space-y-4 px-6 py-5">
          <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200/70">
            <div>
              <p className="text-xs font-medium text-slate-500">Total Paid Budget</p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums text-slate-900">
                {formatUsd(totalBudgetCents)}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Est. Registrations</p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums text-teal-800">
                {totalEstimatedRegistrations}
              </p>
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Assets Going Live ({items.length})
            </p>
            <ul className="max-h-44 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200">
              {items.map((item, idx) => (
                <li
                  key={`${item.label}-${idx}`}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                >
                  <span className="font-medium text-slate-800">{item.label}</span>
                  <div className="flex items-center gap-2 text-slate-500">
                    {typeof item.budgetCents === "number" && (
                      <span className="tabular-nums">{formatUsd(item.budgetCents)}</span>
                    )}
                    <span className="rounded-full bg-teal-50 px-2 py-0.5 font-semibold text-teal-800">
                      {item.status}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-700">
            <input
              type="checkbox"
              checked={checked}
              disabled={busy}
              onChange={(e) => setChecked(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-700"
            />
            <span>
              I confirm every asset has been reviewed and approved. Launching is simulated and will
              lock this campaign as read-only with an immutable receipt.
            </span>
          </label>

          {error && (
            <p
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              {error}
            </p>
          )}
        </div>

        <footer className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50/70 px-6 py-4 rounded-b-2xl">
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            ref={confirmButtonRef}
            type="button"
            disabled={!checked || busy}
            onClick={handleConfirm}
            className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-teal-700/50"
          >
            {busy ? "Launching..." : "Confirm & Launch"}
          </button>
        </footer>
      </div>
    </dialog>
  );
}

export default LaunchConfirmationModal;
