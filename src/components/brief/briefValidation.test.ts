import { describe, expect, it } from "vitest";
import {
  buildSampleBriefValues,
  formatLocalDateTimeInput,
  getBrowserTimeZone,
  localDateTimeToIsoUtc,
  parseRegistrationGoal,
  parseUsdToCents,
  validateBriefForm,
  type BriefFormValues,
} from "./briefValidation";

describe("parseUsdToCents", () => {
  it("converts whole dollars, commas, and optional $ sign accurately", () => {
    expect(parseUsdToCents("4000")).toEqual({ ok: true, value: 400000 });
    expect(parseUsdToCents("4,000")).toEqual({ ok: true, value: 400000 });
    expect(parseUsdToCents("$4,000.00")).toEqual({ ok: true, value: 400000 });
    expect(parseUsdToCents("  $1,250.5  ")).toEqual({ ok: true, value: 125050 });
  });

  it("avoids floating-point rounding errors on tricky decimals", () => {
    expect(parseUsdToCents("19.99")).toEqual({ ok: true, value: 1999 });
    expect(parseUsdToCents("0.01")).toEqual({ ok: true, value: 1 });
    expect(parseUsdToCents("1.14")).toEqual({ ok: true, value: 114 });
    expect(parseUsdToCents("29.10")).toEqual({ ok: true, value: 2910 });
  });

  it("rejects more than two decimal places", () => {
    expect(parseUsdToCents("4000.005").ok).toBe(false);
    expect(parseUsdToCents("10.123").ok).toBe(false);
  });

  it("rejects empty, zero, negative, and malformed values", () => {
    expect(parseUsdToCents("").ok).toBe(false);
    expect(parseUsdToCents("   ").ok).toBe(false);
    expect(parseUsdToCents("0").ok).toBe(false);
    expect(parseUsdToCents("0.00").ok).toBe(false);
    expect(parseUsdToCents("-100").ok).toBe(false);
    expect(parseUsdToCents("4000.").ok).toBe(false);
    expect(parseUsdToCents("abc").ok).toBe(false);
    expect(parseUsdToCents("40,00").ok).toBe(false);
  });
});

describe("parseRegistrationGoal", () => {
  it("accepts positive whole numbers", () => {
    expect(parseRegistrationGoal("1")).toEqual({ ok: true, value: 1 });
    expect(parseRegistrationGoal("120")).toEqual({ ok: true, value: 120 });
    expect(parseRegistrationGoal("1,500")).toEqual({ ok: true, value: 1500 });
  });

  it("rejects fractional, zero, negative, blank, and non-numeric goals", () => {
    expect(parseRegistrationGoal("12.5").ok).toBe(false);
    expect(parseRegistrationGoal("12.0").ok).toBe(false);
    expect(parseRegistrationGoal("0").ok).toBe(false);
    expect(parseRegistrationGoal("-5").ok).toBe(false);
    expect(parseRegistrationGoal("").ok).toBe(false);
    expect(parseRegistrationGoal("abc").ok).toBe(false);
  });
});

describe("localDateTimeToIsoUtc", () => {
  const fixedNow = new Date(2026, 11, 30, 10, 0, 0, 0);

  it("converts a valid future local date/time string to ISO UTC", () => {
    const future = new Date(2027, 0, 14, 18, 30, 0, 0);
    const localInput = formatLocalDateTimeInput(future);
    const result = localDateTimeToIsoUtc(localInput, fixedNow);

    expect(result).toEqual({ ok: true, value: future.toISOString() });
  });

  it("rejects past and present times", () => {
    const past = formatLocalDateTimeInput(new Date(2026, 11, 29, 10, 0, 0, 0));
    const exactNow = formatLocalDateTimeInput(fixedNow);

    expect(localDateTimeToIsoUtc(past, fixedNow).ok).toBe(false);
    expect(localDateTimeToIsoUtc(exactNow, fixedNow).ok).toBe(false);
  });

  it("rejects malformed strings and impossible calendar dates", () => {
    expect(localDateTimeToIsoUtc("", fixedNow).ok).toBe(false);
    expect(localDateTimeToIsoUtc("not-a-date", fixedNow).ok).toBe(false);
    expect(localDateTimeToIsoUtc("2027-02-31T18:00", fixedNow).ok).toBe(false);
    expect(localDateTimeToIsoUtc("2027-13-01T18:00", fixedNow).ok).toBe(false);
    expect(localDateTimeToIsoUtc("2027-01-14T25:00", fixedNow).ok).toBe(false);
  });
});

describe("validateBriefForm", () => {
  const fixedNow = new Date(2026, 11, 30, 10, 0, 0, 0);

  it("validates sample Online MBA brief values into a clean BriefInput", () => {
    const sample = buildSampleBriefValues(fixedNow);
    const result = validateBriefForm(sample, "America/New_York", fixedNow);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.eventType).toBe("Webinar");
      expect(result.data.program).toBe("Online MBA");
      expect(result.data.timeZone).toBe("America/New_York");
      expect(result.data.registrationGoal).toBe(120);
      expect(result.data.paidBudgetCents).toBe(400000);
      expect(result.data.startsAt.endsWith("Z")).toBe(true);
      expect(new Date(result.data.startsAt).getTime()).toBeGreaterThan(fixedNow.getTime());
    }
  });

  it("reports inline errors for all missing or whitespace-only fields", () => {
    const empty: BriefFormValues = {
      eventType: "   ",
      program: "",
      title: "",
      startsAtLocal: "",
      audience: "  ",
      registrationGoal: "",
      paidBudgetUsd: "",
    };

    const result = validateBriefForm(empty, "UTC", fixedNow);
    expect(result.ok).toBe(false);
    if (!result.ok && result.errors) {
      expect(result.errors.eventType).toBeTruthy();
      expect(result.errors.program).toBeTruthy();
      expect(result.errors.title).toBeTruthy();
      expect(result.errors.startsAtLocal).toBeTruthy();
      expect(result.errors.audience).toBeTruthy();
      expect(result.errors.registrationGoal).toBeTruthy();
      expect(result.errors.paidBudgetUsd).toBeTruthy();
    }
  });

  it("falls back to UTC when given an invalid time zone", () => {
    const sample = buildSampleBriefValues(fixedNow);
    const result = validateBriefForm(sample, "Invalid/Timezone", fixedNow);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.timeZone).toBe("UTC");
    }
  });
});

describe("getBrowserTimeZone", () => {
  it("returns a non-empty time zone string", () => {
    const tz = getBrowserTimeZone();
    expect(typeof tz).toBe("string");
    expect(tz.length).toBeGreaterThan(0);
  });
});
