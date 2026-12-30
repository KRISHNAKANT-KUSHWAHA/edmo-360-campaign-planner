"use client";

import { useFormStatus } from "react-dom";

interface SubmitButtonProps {
  disabled: boolean;
}

export function SubmitButton({ disabled }: SubmitButtonProps) {
  const { pending } = useFormStatus();
  const isDisabled = disabled || pending;

  return (
    <button
      type="submit"
      disabled={isDisabled}
      aria-busy={pending}
      className="group inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-150 hover:bg-teal-800 hover:shadow active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:bg-teal-700/60 disabled:shadow-none disabled:active:scale-100"
    >
      {pending ? (
        <>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            className="h-4 w-4 animate-spin"
          >
            <circle
              cx="12"
              cy="12"
              r="9"
              stroke="currentColor"
              strokeWidth="3"
              className="opacity-25"
            />
            <path
              fill="currentColor"
              d="M4 12a8 8 0 0 1 8-8V1a11 11 0 0 0-11 11h3Z"
              className="opacity-90"
            />
          </svg>
          Signing in...
        </>
      ) : (
        <>
          Sign in
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M3.25 8h9.5m0 0L8.75 4m4 4-4 4"
            />
          </svg>
        </>
      )}
    </button>
  );
}
