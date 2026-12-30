"use client";

import { useEffect, useRef } from "react";

import AuditTimeline, {type AuditTimelineEvent} from "../audit/AuditTimeline";
export type AuditLogEntry = AuditTimelineEvent;

export interface AuditLogDrawerProps {
  open: boolean;
  entries: AuditLogEntry[];
  loading?: boolean;
  error?: string | null;
  hasMore?: boolean;
  onClose: () => void;
  onLoadMore?: () => void;
}

export function AuditLogDrawer({
  open,
  entries,
  loading = false,
  error = null,
  hasMore = false,
  onClose,
  onLoadMore,
}: AuditLogDrawerProps) {
  const drawerRef = useRef<HTMLElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const drawer = drawerRef.current;
    const getFocusable = () =>
      drawer
        ? Array.from(
            drawer.querySelectorAll<HTMLElement>(
              'button:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'
            )
          )
        : [];

    getFocusable()[0]?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
        return;
      }
      if (event.key === "Tab" && drawer) {
        const focusable = getFocusable();
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      previousFocusRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="audit-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        ref={drawerRef}
        className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-teal-700">
              Activity History
            </p>
            <h2
              id="audit-drawer-title"
              className="text-lg font-semibold text-slate-900"
            >
              Audit Log
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close audit log"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5">
              <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
            </svg>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {error && (
            <p
              role="alert"
              className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              {error}
            </p>
          )}

          {loading && entries.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              Loading activity history...
            </p>
          ) : entries.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No audit events recorded yet.
            </p>
          ) : (
            <AuditTimeline events={entries}/>
          )}

          {hasMore && onLoadMore && (
            <div className="mt-4">
              <button
                type="button"
                disabled={loading}
                onClick={onLoadMore}
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                {loading ? "Loading..." : "Load older events"}
              </button>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

export default AuditLogDrawer;
