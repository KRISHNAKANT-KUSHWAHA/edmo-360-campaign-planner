"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { FormField } from "./FormField";
import {
  EVENT_TYPE_OPTIONS,
  INITIAL_BRIEF_VALUES,
  PROGRAM_SUGGESTIONS,
  buildSampleBriefValues,
  formatUsdFromCents,
  getBrowserTimeZone,
  parseUsdToCents,
  validateBriefForm,
  type BriefFieldName,
  type BriefFormErrors,
  type BriefFormValues,
  type BriefInput,
} from "./briefValidation";

export type { BriefInput };

export interface BriefFormProps {
  onSubmit: (data: BriefInput) => Promise<void>;
}

const FIELD_ORDER: BriefFieldName[] = [
  "eventType",
  "program",
  "title",
  "startsAtLocal",
  "audience",
  "registrationGoal",
  "paidBudgetUsd",
];

function getInputClassName(hasError: boolean, extra = ""): string {
  const base =
    "w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-xs transition-colors duration-150 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";
  const state = hasError
    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
    : "border-slate-300 hover:border-slate-400 focus:border-teal-600 focus:ring-teal-600/20";
  return `${base} ${state} ${extra}`.trim();
}

export default function BriefForm({ onSubmit }: BriefFormProps) {
  const formId = useId();
  const programListId = `${formId}-program-suggestions`;

  const [values, setValues] = useState<BriefFormValues>(INITIAL_BRIEF_VALUES);
  const [errors, setErrors] = useState<BriefFormErrors>({});
  const [touched, setTouched] = useState<Partial<Record<BriefFieldName, boolean>>>({});
  const [timeZone, setTimeZone] = useState<string>("UTC");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);

  const submittingRef = useRef(false);
  const fieldRefs = useRef<
    Partial<Record<BriefFieldName, HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null>>
  >({});

  useEffect(() => {
    setTimeZone(getBrowserTimeZone());
  }, []);

  const getFieldId = (name: BriefFieldName) => `${formId}-${name}`;

  const getDescribedBy = (name: BriefFieldName, hasHint: boolean): string | undefined => {
    const id = getFieldId(name);
    if (errors[name]) {
      return `${id}-error`;
    }
    if (hasHint) {
      return `${id}-hint`;
    }
    return undefined;
  };

  const setFieldRef =
    (name: BriefFieldName) =>
    (el: HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null) => {
      fieldRefs.current[name] = el;
    };

  const validateSingleField = (
    nextValues: BriefFormValues,
    name: BriefFieldName
  ): string | undefined => {
    const result = validateBriefForm(nextValues, timeZone);
    if (result.ok) {
      return undefined;
    }
    return result.errors?.[name];
  };

  const handleFieldChange =
    (name: BriefFieldName) =>
    (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      const nextValue = event.target.value;
      const nextValues: BriefFormValues = { ...values, [name]: nextValue };
      setValues(nextValues);

      if (submitError) {
        setSubmitError(null);
      }

      if (touched[name] || hasAttemptedSubmit || errors[name]) {
        const fieldError = validateSingleField(nextValues, name);
        setErrors((prev) => {
          const updated = { ...prev };
          if (fieldError) {
            updated[name] = fieldError;
          } else {
            delete updated[name];
          }
          return updated;
        });
      }
    };

  const handleFieldBlur = (name: BriefFieldName) => () => {
    setTouched((prev) => ({ ...prev, [name]: true }));
    const fieldError = validateSingleField(values, name);
    setErrors((prev) => {
      const updated = { ...prev };
      if (fieldError) {
        updated[name] = fieldError;
      } else {
        delete updated[name];
      }
      return updated;
    });
  };

  const handleFillSample = () => {
    if (submittingRef.current || isSubmitting) {
      return;
    }
    const sample = buildSampleBriefValues();
    setValues(sample);
    setErrors({});
    setTouched({});
    setSubmitError(null);
    setHasAttemptedSubmit(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // Guard against duplicate submissions before React state re-renders.
    if (submittingRef.current) {
      return;
    }

    setHasAttemptedSubmit(true);
    setSubmitError(null);

    const validation = validateBriefForm(values, timeZone);
    if (!validation.ok) {
      const nextErrors = validation.errors ?? {};
      setErrors(nextErrors);
      const firstInvalidField = FIELD_ORDER.find((field) => nextErrors[field]);
      if (firstInvalidField) {
        fieldRefs.current[firstInvalidField]?.focus();
      }
      return;
    }

    setErrors({});
    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      await onSubmit(validation.data);
    } catch (error) {
      const message =
        error instanceof Error && error.message.trim()
          ? error.message
          : "We could not save your campaign brief. Please check your connection and try again.";
      setSubmitError(message);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const parsedBudgetPreview =
    values.paidBudgetUsd.trim().length > 0 ? parseUsdToCents(values.paidBudgetUsd) : null;

  return (
    <section
      aria-labelledby={`${formId}-heading`}
      className="mx-auto w-full max-w-3xl rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 px-6 py-5 sm:flex-row sm:items-start sm:justify-between sm:px-8">
        <div className="flex items-start gap-3.5">
          <div
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-700 text-white shadow-xs"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3 3 7.5 12 12l9-4.5L12 3Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M5.5 10.5v5.25c0 1.1 2.9 3.25 6.5 3.25s6.5-2.15 6.5-3.25V10.5" />
            </svg>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
              Connected University · EDMO 360
            </p>
            <h2
              id={`${formId}-heading`}
              className="mt-0.5 text-xl font-semibold tracking-tight text-slate-900"
            >
              Campaign Brief
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Define your recruitment event details to generate tailored channel recommendations.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleFillSample}
          disabled={isSubmitting}
          className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 self-start rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-xs transition-colors duration-150 hover:border-teal-600 hover:bg-teal-50 hover:text-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-600/25 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-0"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="h-3.5 w-3.5"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 2.25v2.5M8 11.25v2.5M2.25 8h2.5M11.25 8h2.5M4.1 4.1l1.6 1.6M10.3 10.3l1.6 1.6M11.9 4.1l-1.6 1.6M5.7 10.3l-1.6 1.6" />
          </svg>
          Fill sample data
        </button>
      </div>

      {/* Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        aria-busy={isSubmitting}
        className="divide-y divide-slate-100"
      >
        {/* Save error banner */}
        {submitError && (
          <div className="px-6 pt-5 sm:px-8">
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                fill="currentColor"
                className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
              >
                <path
                  fillRule="evenodd"
                  d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM8.28 7.22a.75.75 0 0 0-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 1 0 1.06 1.06L10 11.06l1.72 1.72a.75.75 0 1 0 1.06-1.06L11.06 10l1.72-1.72a.75.75 0 0 0-1.06-1.06L10 8.94 8.28 7.22Z"
                  clipRule="evenodd"
                />
              </svg>
              <div>
                <p className="font-medium">Could not save campaign brief</p>
                <p className="mt-0.5 text-rose-700">{submitError}</p>
              </div>
            </div>
          </div>
        )}

        {/* Section 1: Event Overview */}
        <fieldset disabled={isSubmitting} className="space-y-5 px-6 py-6 sm:px-8">
          <legend className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Event Overview
          </legend>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <FormField
              id={getFieldId("eventType")}
              label="Event Type"
              required
              error={errors.eventType}
            >
              <select
                ref={setFieldRef("eventType")}
                id={getFieldId("eventType")}
                name="eventType"
                value={values.eventType}
                onChange={handleFieldChange("eventType")}
                onBlur={handleFieldBlur("eventType")}
                aria-invalid={Boolean(errors.eventType)}
                aria-describedby={getDescribedBy("eventType", false)}
                className={getInputClassName(Boolean(errors.eventType))}
              >
                <option value="">Select event type...</option>
                {EVENT_TYPE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              id={getFieldId("program")}
              label="Program"
              required
              error={errors.program}
            >
              <input
                ref={setFieldRef("program")}
                id={getFieldId("program")}
                name="program"
                type="text"
                list={programListId}
                autoComplete="off"
                placeholder="e.g., Online MBA"
                value={values.program}
                onChange={handleFieldChange("program")}
                onBlur={handleFieldBlur("program")}
                aria-invalid={Boolean(errors.program)}
                aria-describedby={getDescribedBy("program", false)}
                className={getInputClassName(Boolean(errors.program))}
              />
              <datalist id={programListId}>
                {PROGRAM_SUGGESTIONS.map((program) => (
                  <option key={program} value={program} />
                ))}
              </datalist>
            </FormField>
          </div>

          <FormField
            id={getFieldId("title")}
            label="Event Title"
            required
            hint="Used in headlines, landing page hero copy, and registration confirmation."
            error={errors.title}
          >
            <input
              ref={setFieldRef("title")}
              id={getFieldId("title")}
              name="title"
              type="text"
              placeholder="e.g., Connected University Online MBA Information Webinar"
              value={values.title}
              onChange={handleFieldChange("title")}
              onBlur={handleFieldBlur("title")}
              aria-invalid={Boolean(errors.title)}
              aria-describedby={getDescribedBy("title", true)}
              className={getInputClassName(Boolean(errors.title))}
            />
          </FormField>
        </fieldset>

        {/* Section 2: Schedule & Audience */}
        <fieldset disabled={isSubmitting} className="space-y-5 px-6 py-6 sm:px-8">
          <legend className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Schedule &amp; Audience
          </legend>

          <FormField
            id={getFieldId("startsAtLocal")}
            label="Event Date and Time"
            required
            hint={`Entered in your local time zone (${timeZone}) and saved in UTC.`}
            error={errors.startsAtLocal}
            labelRight={
              <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  className="h-3 w-3 text-teal-700"
                >
                  <circle cx="8" cy="8" r="6" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 4.75V8l2.25 1.5" />
                </svg>
                {timeZone}
              </span>
            }
          >
            <input
              ref={setFieldRef("startsAtLocal")}
              id={getFieldId("startsAtLocal")}
              name="startsAtLocal"
              type="datetime-local"
              value={values.startsAtLocal}
              onChange={handleFieldChange("startsAtLocal")}
              onBlur={handleFieldBlur("startsAtLocal")}
              aria-invalid={Boolean(errors.startsAtLocal)}
              aria-describedby={getDescribedBy("startsAtLocal", true)}
              className={getInputClassName(Boolean(errors.startsAtLocal))}
            />
          </FormField>

          <FormField
            id={getFieldId("audience")}
            label="Target Audience"
            required
            hint="Describe career stage, location, or interests to guide channel targeting and ad copy."
            error={errors.audience}
          >
            <textarea
              ref={setFieldRef("audience")}
              id={getFieldId("audience")}
              name="audience"
              rows={3}
              placeholder="e.g., Mid-career working professionals with 3–8 years of experience seeking a flexible graduate business degree."
              value={values.audience}
              onChange={handleFieldChange("audience")}
              onBlur={handleFieldBlur("audience")}
              aria-invalid={Boolean(errors.audience)}
              aria-describedby={getDescribedBy("audience", true)}
              className={getInputClassName(Boolean(errors.audience), "resize-y min-h-[88px]")}
            />
          </FormField>
        </fieldset>

        {/* Section 3: Targets & Paid Budget */}
        <fieldset disabled={isSubmitting} className="space-y-5 px-6 py-6 sm:px-8">
          <legend className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Targets &amp; Paid Budget
          </legend>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <FormField
              id={getFieldId("registrationGoal")}
              label="Registration Goal"
              required
              hint="Whole number of target event registrations."
              error={errors.registrationGoal}
            >
              <input
                ref={setFieldRef("registrationGoal")}
                id={getFieldId("registrationGoal")}
                name="registrationGoal"
                type="text"
                inputMode="numeric"
                placeholder="e.g., 120"
                value={values.registrationGoal}
                onChange={handleFieldChange("registrationGoal")}
                onBlur={handleFieldBlur("registrationGoal")}
                aria-invalid={Boolean(errors.registrationGoal)}
                aria-describedby={getDescribedBy("registrationGoal", true)}
                className={getInputClassName(Boolean(errors.registrationGoal), "tabular-nums")}
              />
            </FormField>

            <FormField
              id={getFieldId("paidBudgetUsd")}
              label="Paid Marketing Budget (USD)"
              required
              hint={
                parsedBudgetPreview?.ok
                  ? `Stored as ${formatUsdFromCents(parsedBudgetPreview.value)} (${parsedBudgetPreview.value.toLocaleString("en-US")} cents).`
                  : "Maximum two decimal places. Allocated across recommended channels."
              }
              error={errors.paidBudgetUsd}
            >
              <div className="relative">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-sm font-medium text-slate-500"
                >
                  $
                </span>
                <input
                  ref={setFieldRef("paidBudgetUsd")}
                  id={getFieldId("paidBudgetUsd")}
                  name="paidBudgetUsd"
                  type="text"
                  inputMode="decimal"
                  placeholder="4000.00"
                  value={values.paidBudgetUsd}
                  onChange={handleFieldChange("paidBudgetUsd")}
                  onBlur={handleFieldBlur("paidBudgetUsd")}
                  aria-invalid={Boolean(errors.paidBudgetUsd)}
                  aria-describedby={getDescribedBy("paidBudgetUsd", true)}
                  className={getInputClassName(
                    Boolean(errors.paidBudgetUsd),
                    "pl-7 pr-14 tabular-nums"
                  )}
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-xs font-semibold uppercase tracking-wide text-slate-400"
                >
                  USD
                </span>
              </div>
            </FormField>
          </div>
        </fieldset>

        {/* Footer Actions */}
        <div className="flex flex-col-reverse gap-3 rounded-b-2xl bg-slate-50/80 px-6 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p className="text-xs text-slate-500">
            Fields marked with <span className="font-semibold text-teal-700">*</span> are required.
            No ads are launched until you review and approve assets.
          </p>

          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors duration-150 hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-600/40 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-teal-700/70 sm:w-auto"
          >
            {isSubmitting ? (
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
                Generating Recommendations...
              </>
            ) : (
              <>
                Generate Recommendations
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  className="h-4 w-4"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.25 8h9.5m0 0L8.75 4m4 4-4 4" />
                </svg>
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
}
