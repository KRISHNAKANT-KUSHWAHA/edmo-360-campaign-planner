"use client";

import { useState } from "react";
import { SubmitButton } from "./SubmitButton";

interface LoginFormFieldsProps {
  ready: boolean;
}

export function LoginFormFields({ ready }: LoginFormFieldsProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const validateEmail = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) {
      return "Enter your university email address.";
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      return "Enter a valid email address (for example, name@example.edu).";
    }
    return null;
  };

  const validatePassword = (value: string) => {
    if (!value) {
      return "Enter your password.";
    }
    return null;
  };

  return (
    <>
      <div className="space-y-1.5">
        <label
          htmlFor="login-email"
          className="block text-sm font-medium text-slate-800"
        >
          Email address
        </label>
        <div className="relative">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-slate-400"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              className="h-4 w-4"
            >
              <rect x="2.5" y="4.5" width="15" height="11" rx="2" />
              <path strokeLinecap="round" strokeLinejoin="round" d="m3.5 6 6.5 4.75L16.5 6" />
            </svg>
          </span>
          <input
            id="login-email"
            required
            type="email"
            name="email"
            autoComplete="username"
            placeholder="name@example.edu"
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? "login-email-error" : undefined}
            onBlur={(e) => setEmailError(validateEmail(e.target.value))}
            onChange={(e) => {
              if (emailError) setEmailError(validateEmail(e.target.value));
            }}
            onInvalid={(e) => {
              e.preventDefault();
              setEmailError(validateEmail(e.currentTarget.value));
            }}
            className={`w-full rounded-lg border bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs transition-all duration-150 focus:outline-none focus:ring-2 ${
              emailError
                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                : "border-slate-300 hover:border-slate-400 focus:border-teal-600 focus:ring-teal-600/20"
            }`}
          />
        </div>
        {emailError && (
          <p
            id="login-email-error"
            role="alert"
            className="text-xs font-medium text-rose-600"
          >
            {emailError}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="login-password"
          className="block text-sm font-medium text-slate-800"
        >
          Password
        </label>
        <div className="relative">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-slate-400"
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              className="h-4 w-4"
            >
              <rect x="4" y="9" width="12" height="8" rx="2" />
              <path strokeLinecap="round" d="M6.75 9V6.75a3.25 3.25 0 0 1 6.5 0V9" />
            </svg>
          </span>
          <input
            id="login-password"
            required
            type={showPassword ? "text" : "password"}
            name="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            aria-invalid={Boolean(passwordError)}
            aria-describedby={passwordError ? "login-password-error" : undefined}
            onBlur={(e) => setPasswordError(validatePassword(e.target.value))}
            onChange={(e) => {
              if (passwordError) setPasswordError(validatePassword(e.target.value));
            }}
            onInvalid={(e) => {
              e.preventDefault();
              setPasswordError(validatePassword(e.currentTarget.value));
            }}
            className={`w-full rounded-lg border bg-white py-2.5 pl-10 pr-11 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs transition-all duration-150 focus:outline-none focus:ring-2 ${
              passwordError
                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                : "border-slate-300 hover:border-slate-400 focus:border-teal-600 focus:ring-teal-600/20"
            }`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            aria-controls="login-password"
            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-slate-400 transition-colors hover:text-teal-700 focus:outline-none focus-visible:text-teal-700 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600"
          >
            {showPassword ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                className="h-4 w-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 3l14 14M8.6 8.6a2 2 0 0 0 2.8 2.8"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6.2 6.3C4.4 7.4 3.1 9 2.5 10c1.4 2.4 4.2 5 7.5 5 1.3 0 2.5-.4 3.6-1M9.1 5.1C9.4 5 9.7 5 10 5c3.3 0 6.1 2.6 7.5 5-.4.7-1.1 1.7-2 2.6"
                />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                className="h-4 w-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2.5 10c1.4-2.4 4.2-5 7.5-5s6.1 2.6 7.5 5c-1.4 2.4-4.2 5-7.5 5s-6.1-2.6-7.5-5Z"
                />
                <circle cx="10" cy="10" r="2.25" />
              </svg>
            )}
          </button>
        </div>
        {passwordError && (
          <p
            id="login-password-error"
            role="alert"
            className="text-xs font-medium text-rose-600"
          >
            {passwordError}
          </p>
        )}
      </div>

      <div className="pt-1">
        <SubmitButton disabled={!ready} />
      </div>
    </>
  );
}
