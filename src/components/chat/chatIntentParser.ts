import type { BriefInput } from "../brief/briefValidation";

export type ChatIntent =
  | {
      type: "CREATE_BRIEF";
      summary: string;
      requiresConfirmation: true;
      brief: BriefInput;
    }
  | {
      type: "APPROVE_PLAN";
      summary: string;
      requiresConfirmation: true;
    }
  | {
      type: "APPROVE_ASSET";
      summary: string;
      requiresConfirmation: true;
      target: string;
    }
  | {
      type: "REGENERATE_ASSET";
      summary: string;
      requiresConfirmation: true;
      target: string;
    }
  | {
      type: "LAUNCH_CAMPAIGN";
      summary: string;
      requiresConfirmation: true;
    }
  | {
      type: "UNKNOWN";
      summary: string;
      requiresConfirmation: false;
    };

const MONTHS: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

const EVENT_TYPE_PATTERNS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /\bwebinar\b/i, label: "Webinar" },
  { pattern: /\binfo(?:rmation)?\s+session\b/i, label: "Information Session" },
  { pattern: /\bopen\s+house\b/i, label: "Virtual Open House" },
  { pattern: /\bworkshop\b/i, label: "Application Workshop" },
  { pattern: /\bq\s*&\s*a\b|\bqna\b/i, label: "Faculty Q&A" },
  { pattern: /\bcampus\s+tour\b/i, label: "Campus Tour" },
];

function parseBudgetCents(text: string): number | null {
  const match = text.match(/(?:\$\s*|\b(?:budget|with|spend)\s+(?:of\s+)?)(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?(?![\d.,])/i);
  if (!match) return null;

  const dollars = Number(match[1].replaceAll(",", ""));
  const cents = Number((match[2] ?? "").padEnd(2, "0"));
  const total = dollars * 100 + cents;
  return Number.isSafeInteger(total) && total > 0 ? total : null;
}

function parseGoal(text: string): number {
  const goalMatch =
    text.match(/\b(?:goal|target)\s*(?:of|:)?\s*(\d{1,5})\b/i) ??
    text.match(/\b(\d{1,5})\s+registrations?\b/i);
  if (goalMatch) {
    const value = Number(goalMatch[1]);
    if (Number.isSafeInteger(value) && value > 0) return value;
  }
  return 100;
}

function parseFutureDate(text: string, now: Date): Date {
  const monthNames = Object.keys(MONTHS).join("|");
  const dateRegex = new RegExp(`\\b(${monthNames})\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?\\b`, "i");
  const match = text.match(dateRegex);

  if (match) {
    const monthIndex = MONTHS[match[1].toLowerCase()];
    const day = Number(match[2]);
    const explicitYear = match[3] ? Number(match[3]) : null;
    const candidateYear = explicitYear ?? now.getFullYear();

    const clock = text.match(/\bat\s+(\d{1,2})(?::(\d\d))?\s*(am|pm)?\b/i);
    const hours = Number(clock?.[1] ?? 17);
    const minutes = Number(clock?.[2] ?? 0);
    const period = clock?.[3]?.toLowerCase();
    if (minutes>59 || (period ? hours<1 || hours>12 : hours>23)) return new Date(NaN);
    const h = period ? hours%12 + (period==="pm" ? 12 : 0) : hours;
    const candidate = new Date(candidateYear, monthIndex, day, h, minutes);
    if (
      candidate.getMonth() === monthIndex &&
      candidate.getDate() === day
    ) {
      if (!explicitYear && candidate.getTime() <= now.getTime()) {
        candidate.setFullYear(candidate.getFullYear() + 1);
      }
      if (candidate.getMonth()===monthIndex && candidate.getHours()===h) return candidate;
    }
    return new Date(NaN);
  }
  if (/\bon\s/i.test(text)) return new Date(NaN);

  // Fallback: 14 days from now at 17:00 local time.
  const fallback = new Date(now.getTime());
  fallback.setDate(fallback.getDate() + 14);
  fallback.setHours(17, 0, 0, 0);
  return fallback;
}

function parseProgram(text: string): string {
  const forMatch = text.match(
    /\bfor\s+(?:the\s+)?([A-Za-z][A-Za-z0-9\s&.-]{2,45}?)(?=\s+(?:on|with|budget|at|for\s+\d|goal|in\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec))|[.,!?]|$)/i
  );
  if (forMatch) {
    return forMatch[1].trim().replace(/\s+/g, " ");
  }
  return "Online MBA";
}

function extractAssetTarget(text: string): string {
  if (/\bgoogle(?:\s+search)?\b/i.test(text)) return "GOOGLE_SEARCH";
  if (/\bmeta|facebook|instagram\b/i.test(text)) return "META";
  if (/\blinkedin\b/i.test(text)) return "LINKEDIN";
  if (/\bretarget(?:ing)?\b/i.test(text)) return "RETARGETING";
  if (/\blanding(?:\s+page)?\b/i.test(text)) return "LANDING_PAGE";
  if (/\b(?:registration\s+)?form\b/i.test(text)) return "REGISTRATION_FORM";
  return "ALL";
}

function formatUsd(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

/**
 * Deterministically parses plain-language campaign planner prompts into typed intents.
 * Every state-changing approval, brief creation, or launch intent sets `requiresConfirmation: true`.
 */
export function parseChatIntent(
  rawInput: string,
  now: Date = new Date(),
  timeZone: string = "UTC"
): ChatIntent {
  const text = rawInput.trim();
  if (!text) {
    return {
      type: "UNKNOWN",
      summary: "Type a request like: “Plan a webinar for the Online MBA on Jan 14 with $4,000”.",
      requiresConfirmation: false,
    };
  }

  // Launch intent (always requires explicit confirmation)
  if (/^(launch|go live|publish)( the)?( campaign)?( now)?[.!]?$/i.test(text)) {
    return {
      type: "LAUNCH_CAMPAIGN",
      summary: "Simulate campaign launch and lock all approved assets.",
      requiresConfirmation: true,
    };
  }

  // Regenerate draft intent
  if (/^(regenerate|rewrite|redraft)\b/i.test(text)) {
    const target = extractAssetTarget(text);
    return {
      type: "REGENERATE_ASSET",
      summary: `Regenerate draft for ${target === "ALL" ? "selected asset" : target.replaceAll("_", " ")}.`,
      requiresConfirmation: true,
      target,
    };
  }

  // Approve plan or asset intent (always requires explicit confirmation)
  if (/^approve\b/i.test(text)) {
    if (/\bplan\b|\boptions?\b|\bchannels?\b/i.test(text)) {
      return {
        type: "APPROVE_PLAN",
        summary: "Approve the channel plan and generate campaign drafts.",
        requiresConfirmation: true,
      };
    }
    const target = extractAssetTarget(text);
    return {
      type: "APPROVE_ASSET",
      summary:
        target === "ALL"
          ? "Approve all compliant campaign assets."
          : `Approve ${target.replaceAll("_", " ")} after server compliance checks.`,
      requiresConfirmation: true,
      target,
    };
  }

  // Create / plan a campaign brief
  if (/^(plan|create|schedule|organize|new brief|webinar|session|workshop|open house)\b/i.test(text)) {
    const eventType =
      EVENT_TYPE_PATTERNS.find((item) => item.pattern.test(text))?.label ?? "Webinar";
    const program = parseProgram(text);
    const budgetCents = parseBudgetCents(text);
    if (!budgetCents) {
      return {
        type: "UNKNOWN",
        summary:
          "Please include a paid budget in USD, for example: “Plan a webinar for the Online MBA on Jan 14 with $4,000”.",
        requiresConfirmation: false,
      };
    }

    const registrationGoal = parseGoal(text);
    const startsAtDate = parseFutureDate(text, now);
    if (!(startsAtDate > now)) return {type:"UNKNOWN",summary:"Use a valid future date and time.",requiresConfirmation:false};
    const dateLabel = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric", hour:"numeric", minute:"2-digit",
    }).format(startsAtDate);

    const brief: BriefInput = {
      eventType,
      program,
      title: `Connected University ${program} ${eventType}`,
      startsAt: startsAtDate.toISOString(),
      timeZone,
      audience: text.match(/\baudience\s*[:=]\s*([^;]+)/i)?.[1]?.trim() || `Prospective ${program} candidates interested in a live ${eventType.toLowerCase()}.`,
      registrationGoal,
      paidBudgetCents: budgetCents,
    };

    return {
      type: "CREATE_BRIEF",
      summary: `Create ${eventType} brief for ${program} on ${dateLabel} ${timeZone} · ${brief.audience} · ${formatUsd(budgetCents)} budget · Goal: ${registrationGoal} registrations.`,
      requiresConfirmation: true,
      brief,
    };
  }

  return {
    type: "UNKNOWN",
    summary:
      "I can help create briefs, approve plans or assets, regenerate drafts, and launch campaigns. Try: “Plan a webinar for the Online MBA on Jan 14 with $4,000”.",
    requiresConfirmation: false,
  };
}
