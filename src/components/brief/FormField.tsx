"use client";

import type { ReactNode } from "react";

interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  labelRight?: ReactNode;
  children: ReactNode;
}

export function FormField({
  id,
  label,
  required = false,
  hint,
  error,
  className = "",
  labelRight,
  children,
}: FormFieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="text-sm font-medium text-slate-800 tracking-tight"
        >
          {label}
          {required && (
            <span className="ml-0.5 text-teal-700" aria-hidden="true">
              *
            </span>
          )}
        </label>
        {labelRight}
      </div>

      {children}

      {hint && !error && (
        <p id={hintId} className="text-xs text-slate-500 leading-relaxed">
          {hint}
        </p>
      )}

      {error && (
        <p
          id={errorId}
          role="alert"
          className="flex items-start gap-1.5 text-xs font-medium text-rose-600 leading-snug"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="currentColor"
            className="mt-0.5 h-3.5 w-3.5 shrink-0"
          >
            <path d="M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM8 5a.75.75 0 0 1 .75.75v2.75a.75.75 0 0 1-1.5 0V5.75A.75.75 0 0 1 8 5Zm0 6.5a.875.875 0 1 1 0-1.75.875.875 0 0 1 0 1.75Z" />
          </svg>
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
