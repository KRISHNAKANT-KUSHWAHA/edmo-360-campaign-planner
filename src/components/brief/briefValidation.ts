export interface BriefInput {
  eventType: string;
  program: string;
  title: string;
  startsAt: string; // ISO 8601 UTC timestamp
  timeZone: string; // IANA time zone identifier
  audience: string;
  registrationGoal: number; // Positive integer
  paidBudgetCents: number; // Positive integer (USD cents)
}

export interface BriefFormValues {
  eventType: string;
  program: string;
  title: string;
  startsAtLocal: string; // YYYY-MM-DDTHH:mm in user's local time zone
  audience: string;
  registrationGoal: string;
  paidBudgetUsd: string;
}

export type BriefFieldName = keyof BriefFormValues;

export type BriefFormErrors = Partial<Record<BriefFieldName, string>>;

export type ConversionResult<T> =
  | { ok: true; value: T; error?: undefined }
  | { ok: false; value?: undefined; error: string };

export type ValidationResult =
  | { ok: true; data: BriefInput; errors?: undefined }
  | { ok: false; data?: undefined; errors: BriefFormErrors };

export const EVENT_TYPE_OPTIONS = [
  "Webinar",
  "Information Session",
  "Virtual Open House",
  "Application Workshop",
  "Faculty Q&A",
  "Campus Tour",
] as const;

export const PROGRAM_SUGGESTIONS = [
  "Online MBA",
  "MS in Data Science",
  "MS in Computer Science",
  "Bachelor of Business Administration",
  "Master of Public Health",
  "Executive Certificate in AI Strategy",
] as const;

export const INITIAL_BRIEF_VALUES: BriefFormValues = {
  eventType: "",
  program: "",
  title: "",
  startsAtLocal: "",
  audience: "",
  registrationGoal: "",
  paidBudgetUsd: "",
};

const MAX_SAFE_BUDGET_CENTS = Number.MAX_SAFE_INTEGER;
const LOCAL_DATETIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const USD_PATTERN = /^(?:\d+|\d{1,3}(?:,\d{3})*)(?:\.(\d+))?$/;
const POSITIVE_INT_PATTERN = /^(?:\d+|\d{1,3}(?:,\d{3})*)$/;

/**
 * Returns the browser's detected IANA time zone, falling back to "UTC".
 */
export function getBrowserTimeZone(): string {
  try {
    const resolved = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (resolved && isValidTimeZone(resolved)) {
      return resolved;
    }
  } catch {
    // Fall through to UTC when Intl timeZone is unavailable.
  }
  return "UTC";
}

function isValidTimeZone(timeZone: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone });
    return true;
  } catch {
    return false;
  }
}

/**
 * Formats a Date into a `YYYY-MM-DDTHH:mm` string in local time for
 * `<input type="datetime-local">`.
 */
export function formatLocalDateTimeInput(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

/**
 * Strictly converts a USD dollar string into positive integer cents without
 * floating-point arithmetic errors (e.g. "19.99" -> 1999, "4,000.5" -> 400050).
 * Rejects blank, negative, zero, non-numeric, and >2 decimal place values.
 */
export function parseUsdToCents(raw: string): ConversionResult<number> {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: "Enter a paid marketing budget in USD." };
  }

  const normalized = trimmed.replace(/^\$\s*/, "");
  if (normalized.startsWith("-")) {
    return { ok: false, error: "Budget must be greater than $0.00." };
  }

  const match = USD_PATTERN.exec(normalized);
  if (!match) {
    return {
      ok: false,
      error: "Enter a valid USD amount (for example, 4000 or 4000.50).",
    };
  }

  const fraction = match[1] ?? "";
  if (fraction.length > 2) {
    return {
      ok: false,
      error: "Budget can include at most two decimal places.",
    };
  }

  const digitsOnly = normalized.replaceAll(",", "");
  const [dollarsPart, centsPart = ""] = digitsOnly.split(".");
  const dollars = Number(dollarsPart);
  const cents = Number(centsPart.padEnd(2, "0"));

  if (!Number.isSafeInteger(dollars) || !Number.isSafeInteger(cents)) {
    return { ok: false, error: "Budget amount is too large." };
  }

  const totalCents = dollars * 100 + cents;
  if (!Number.isSafeInteger(totalCents) || totalCents > MAX_SAFE_BUDGET_CENTS) {
    return { ok: false, error: "Budget amount is too large." };
  }

  if (totalCents <= 0) {
    return { ok: false, error: "Budget must be greater than $0.00." };
  }

  return { ok: true, value: totalCents };
}

/**
 * Formats integer cents as a USD currency string (e.g. 400000 -> "$4,000.00").
 */
export function formatUsdFromCents(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

/**
 * Strictly parses a positive whole-number registration goal.
 * Rejects blank, zero, negative, fractional (e.g. "12.5" or "12.0"), and non-numeric values.
 */
export function parseRegistrationGoal(raw: string): ConversionResult<number> {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: "Enter a registration goal." };
  }

  if (trimmed.startsWith("-")) {
    return { ok: false, error: "Registration goal must be a positive whole number." };
  }

  if (trimmed.includes(".")) {
    return { ok: false, error: "Registration goal must be a whole number (no decimals)." };
  }

  if (!POSITIVE_INT_PATTERN.test(trimmed)) {
    return { ok: false, error: "Enter a valid positive whole number." };
  }

  const parsed = Number(trimmed.replaceAll(",", ""));
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    return { ok: false, error: "Registration goal must be at least 1." };
  }

  return { ok: true, value: parsed };
}

/**
 * Converts a `YYYY-MM-DDTHH:mm` local date/time string into an ISO 8601 UTC string.
 * Rejects malformed strings, impossible calendar dates (e.g. Feb 31), and past times.
 */
export function localDateTimeToIsoUtc(
  localValue: string,
  now: Date = new Date()
): ConversionResult<string> {
  const trimmed = localValue.trim();
  if (!trimmed) {
    return { ok: false, error: "Select an event date and time." };
  }

  const match = LOCAL_DATETIME_PATTERN.exec(trimmed);
  if (!match) {
    return { ok: false, error: "Enter a valid date and time." };
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);

  if (month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) {
    return { ok: false, error: "Enter a valid date and time." };
  }

  const localDate = new Date(year, month - 1, day, hour, minute, 0, 0);

  // Verify the Date constructor did not roll over an invalid day (e.g. Feb 30 -> Mar 2).
  if (
    localDate.getFullYear() !== year ||
    localDate.getMonth() !== month - 1 ||
    localDate.getDate() !== day ||
    localDate.getHours() !== hour ||
    localDate.getMinutes() !== minute
  ) {
    return { ok: false, error: "Enter a valid calendar date and time." };
  }

  if (Number.isNaN(localDate.getTime())) {
    return { ok: false, error: "Enter a valid date and time." };
  }

  if (localDate.getTime() <= now.getTime()) {
    return { ok: false, error: "Event date and time must be in the future." };
  }

  return { ok: true, value: localDate.toISOString() };
}

/**
 * Generates sample values for a future fictional Connected University Online MBA webinar.
 */
export function buildSampleBriefValues(now: Date = new Date()): BriefFormValues {
  const sampleDate = new Date(now.getTime());
  sampleDate.setDate(sampleDate.getDate() + 14);
  sampleDate.setHours(18, 0, 0, 0);

  return {
    eventType: "Webinar",
    program: "Online MBA",
    title: "Connected University Online MBA Information Webinar",
    startsAtLocal: formatLocalDateTimeInput(sampleDate),
    audience:
      "Mid-career working professionals with 3–8 years of experience seeking a flexible, accredited graduate business degree.",
    registrationGoal: "120",
    paidBudgetUsd: "4000.00",
  };
}

/**
 * Validates all campaign brief form fields and produces a normalized `BriefInput`.
 */
export function validateBriefForm(
  values: BriefFormValues,
  timeZone: string,
  now: Date = new Date()
): ValidationResult {
  const errors: BriefFormErrors = {};

  const eventType = values.eventType.trim();
  if (!eventType) {
    errors.eventType = "Select an event type.";
  }

  const program = values.program.trim();
  if (!program) {
    errors.program = "Enter the academic program.";
  }

  const title = values.title.trim();
  if (!title) {
    errors.title = "Enter an event title.";
  }

  const dateResult = localDateTimeToIsoUtc(values.startsAtLocal, now);
  if (!dateResult.ok) {
    errors.startsAtLocal = dateResult.error;
  }

  const audience = values.audience.trim();
  if (!audience) {
    errors.audience = "Describe the target audience.";
  }

  const goalResult = parseRegistrationGoal(values.registrationGoal);
  if (!goalResult.ok) {
    errors.registrationGoal = goalResult.error;
  }

  const budgetResult = parseUsdToCents(values.paidBudgetUsd);
  if (!budgetResult.ok) {
    errors.paidBudgetUsd = budgetResult.error;
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const resolvedTimeZone = isValidTimeZone(timeZone) ? timeZone : "UTC";

  return {
    ok: true,
    data: {
      eventType,
      program,
      title,
      startsAt: (dateResult as { ok: true; value: string }).value,
      timeZone: resolvedTimeZone,
      audience,
      registrationGoal: (goalResult as { ok: true; value: number }).value,
      paidBudgetCents: (budgetResult as { ok: true; value: number }).value,
    },
  };
}
