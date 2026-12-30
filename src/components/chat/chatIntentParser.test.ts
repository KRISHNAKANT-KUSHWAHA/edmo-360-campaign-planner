import { describe, expect, it } from "vitest";
import { parseChatIntent } from "./chatIntentParser";

describe("parseChatIntent", () => {
  const fixedNow = new Date(2026, 11, 30, 10, 0, 0, 0);

  it("parses the assignment example prompt into a CREATE_BRIEF intent with confirmation", () => {
    const intent = parseChatIntent(
      "Plan a webinar for the Online MBA on Jan 14 with $4,000",
      fixedNow,
      "America/New_York"
    );

    expect(intent.type).toBe("CREATE_BRIEF");
    expect(intent.requiresConfirmation).toBe(true);
    if (intent.type === "CREATE_BRIEF") {
      expect(intent.brief.eventType).toBe("Webinar");
      expect(intent.brief.program).toBe("Online MBA");
      expect(intent.brief.paidBudgetCents).toBe(400000);
      expect(intent.brief.timeZone).toBe("America/New_York");
      expect(new Date(intent.brief.startsAt).getFullYear()).toBe(2027);
      expect(new Date(intent.brief.startsAt).getMonth()).toBe(0);
      expect(new Date(intent.brief.startsAt).getDate()).toBe(14);
    }
  });

  it("parses custom registration goal and decimal budget accurately", () => {
    const intent = parseChatIntent(
      "Create an info session for MS in Data Science with $2,500.50 goal 150",
      fixedNow,
      "UTC"
    );

    expect(intent.type).toBe("CREATE_BRIEF");
    if (intent.type === "CREATE_BRIEF") {
      expect(intent.brief.eventType).toBe("Information Session");
      expect(intent.brief.program).toBe("MS in Data Science");
      expect(intent.brief.paidBudgetCents).toBe(250050);
      expect(intent.brief.registrationGoal).toBe(150);
    }
  });

  it("requires explicit confirmation for APPROVE_PLAN", () => {
    const intent = parseChatIntent("Approve the channel plan", fixedNow);
    expect(intent.type).toBe("APPROVE_PLAN");
    expect(intent.requiresConfirmation).toBe(true);
  });

  it("requires explicit confirmation for APPROVE_ASSET", () => {
    const intent = parseChatIntent("Approve Google Search ad", fixedNow);
    expect(intent.type).toBe("APPROVE_ASSET");
    expect(intent.requiresConfirmation).toBe(true);
    if (intent.type === "APPROVE_ASSET") {
      expect(intent.target).toBe("GOOGLE_SEARCH");
    }
  });

  it("parses REGENERATE_ASSET for landing page and channels", () => {
    const intent = parseChatIntent("Regenerate landing page", fixedNow);
    expect(intent.type).toBe("REGENERATE_ASSET");
    if (intent.type === "REGENERATE_ASSET") {
      expect(intent.target).toBe("LANDING_PAGE");
    }
  });

  it("requires explicit confirmation for LAUNCH_CAMPAIGN", () => {
    const intent = parseChatIntent("Launch campaign now", fixedNow);
    expect(intent.type).toBe("LAUNCH_CAMPAIGN");
    expect(intent.requiresConfirmation).toBe(true);
  });

  it("returns UNKNOWN when budget is missing from a brief request", () => {
    const intent = parseChatIntent("Plan a webinar for the Online MBA on Jan 14", fixedNow);
    expect(intent.type).toBe("UNKNOWN");
    expect(intent.requiresConfirmation).toBe(false);
  });

  it("returns UNKNOWN for blank or unrecognized input", () => {
    expect(parseChatIntent("   ", fixedNow).type).toBe("UNKNOWN");
    expect(parseChatIntent("hello there", fixedNow).type).toBe("UNKNOWN");
  });
});
