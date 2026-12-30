import { describe, expect, it } from "vitest";
import { recommend } from "../../lib/forecast";
import {
  computeBudgetDistribution,
  computeDashboardStats,
  deriveCampaignStatus,
  filterCampaigns,
  type DashboardCampaign,
} from "./metrics";

function makeSampleCampaigns(): DashboardCampaign[] {
  const mbaOptions = recommend({
    program: "Online MBA",
    audience: "Working professionals",
    eventType: "Webinar",
    paidBudgetCents: 400000,
  }).map((o) => ({ ...o, selected: true })); // Equal $1,000 each -> 25 + 40 + 12 + 50 = 127

  const dsOptions = recommend({
    program: "MS in Data Science",
    audience: "STEM graduates",
    eventType: "Information Session",
    paidBudgetCents: 200000,
  }).map((o) => ({
    ...o,
    selected: o.channel === "GOOGLE_SEARCH" || o.channel === "META",
  })); // $500 Google (12) + $500 Meta (20) = $1,000, 32 est

  return [
    {
      id: "c1",
      title: "Online MBA Webinar",
      program: "Online MBA",
      eventType: "Webinar",
      startsAt: "2027-01-14T18:00:00.000Z",
      registrationGoal: 120,
      paidBudgetCents: 400000,
      version: 2,
      plan: { status: "PROPOSED", options: mbaOptions },
    },
    {
      id: "c2",
      title: "Data Science Info Session",
      program: "MS in Data Science",
      eventType: "Information Session",
      startsAt: "2027-02-10T17:00:00.000Z",
      registrationGoal: 80,
      paidBudgetCents: 200000,
      version: 5,
      plan: {
        status: "LAUNCHED",
        options: dsOptions,
        assets: [{ id: "a1", approvedAt: "2027-01-01T12:00:00.000Z" }],
      },
    },
    {
      id: "c3",
      title: "Executive AI Certificate Q&A",
      program: "AI Strategy",
      eventType: "Faculty Q&A",
      registrationGoal: 50,
      paidBudgetCents: 0,
      version: 3,
      plan: {
        status: "APPROVED",
        options: [],
        assets: [{ id: "a2", approvedAt: null }],
      },
    },
  ];
}

describe("computeDashboardStats", () => {
  it("handles zero campaigns without NaN or divide-by-zero", () => {
    const stats = computeDashboardStats([]);
    expect(stats).toEqual({
      totalCampaigns: 0,
      pendingApprovals: 0,
      launchedCampaigns: 0,
      selectedBudgetCents: 0,
      totalPlannedBudgetCents: 0,
      estimatedRegistrations: 0,
      totalRegistrationGoal: 0,
      goalProgressPercent: 0,
    });
  });

  it("reuses forecast calculations accurately across multiple campaigns", () => {
    const stats = computeDashboardStats(makeSampleCampaigns());
    expect(stats.totalCampaigns).toBe(3);
    expect(stats.pendingApprovals).toBe(2); // c1 PROPOSED + c3 APPROVED with unapproved asset
    expect(stats.launchedCampaigns).toBe(1);
    expect(stats.selectedBudgetCents).toBe(500000); // $4,000 + $1,000
    expect(stats.totalPlannedBudgetCents).toBe(600000); // $4,000 + $2,000 + $0
    expect(stats.estimatedRegistrations).toBe(159); // 127 + 32
    expect(stats.totalRegistrationGoal).toBe(250); // 120 + 80 + 50
    expect(stats.goalProgressPercent).toBe(64); // Math.round(159 / 250 * 100)
  });
});

describe("computeBudgetDistribution", () => {
  it("handles zero budgets cleanly", () => {
    const result = computeBudgetDistribution([]);
    expect(result.totalBudgetCents).toBe(0);
    expect(result.slices).toHaveLength(4);
    expect(result.slices.every((s) => s.percentage === 0 && s.budgetCents === 0)).toBe(true);
  });

  it("aggregates selected budget and percentages by channel", () => {
    const result = computeBudgetDistribution(makeSampleCampaigns());
    expect(result.totalBudgetCents).toBe(500000);

    const google = result.slices.find((s) => s.channel === "GOOGLE_SEARCH")!;
    const meta = result.slices.find((s) => s.channel === "META")!;
    const linkedin = result.slices.find((s) => s.channel === "LINKEDIN")!;
    const retargeting = result.slices.find((s) => s.channel === "RETARGETING")!;

    expect(google.budgetCents).toBe(150000);
    expect(meta.budgetCents).toBe(150000);
    expect(linkedin.budgetCents).toBe(100000);
    expect(retargeting.budgetCents).toBe(100000);

    expect(google.percentage).toBeCloseTo(30, 5);
    expect(meta.percentage).toBeCloseTo(30, 5);
    expect(linkedin.percentage).toBeCloseTo(20, 5);
    expect(retargeting.percentage).toBeCloseTo(20, 5);
  });
});

describe("deriveCampaignStatus & filterCampaigns", () => {
  it("derives DRAFT when plan is null", () => {
    const draft: DashboardCampaign = {
      id: "d1",
      title: "Draft Event",
      registrationGoal: 20,
      paidBudgetCents: 100000,
      version: 1,
      plan: null,
    };
    expect(deriveCampaignStatus(draft)).toBe("DRAFT");
  });

  it("filters by search query and status", () => {
    const campaigns = makeSampleCampaigns();
    expect(filterCampaigns(campaigns, "mba", "ALL")).toHaveLength(1);
    expect(filterCampaigns(campaigns, "", "LAUNCHED").map((c) => c.id)).toEqual(["c2"]);
    expect(filterCampaigns(campaigns, "mba", "LAUNCHED")).toHaveLength(0);
    expect(filterCampaigns(campaigns, "data science", "LAUNCHED")).toHaveLength(1);
  });
});
