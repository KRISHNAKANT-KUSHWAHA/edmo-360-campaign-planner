import { channels, estimate, totals, type Option } from "../../lib/forecast";

export type ChannelKey = (typeof channels)[number];

export type CampaignLifecycleStatus = "DRAFT" | "PROPOSED" | "APPROVED" | "LAUNCHED";

export type CampaignStatusFilter = "ALL" | CampaignLifecycleStatus;

export interface DashboardAsset {
  id: string;
  approvedAt: string | Date | null;
}

export interface DashboardPlan {
  status: string;
  options: Option[];
  assets?: DashboardAsset[];
}

export interface DashboardCampaign {
  id: string;
  title: string;
  program?: string;
  eventType?: string;
  startsAt?: string | Date;
  registrationGoal: number;
  paidBudgetCents: number;
  version: number;
  plan: DashboardPlan | null;
}

export interface DashboardStats {
  totalCampaigns: number;
  pendingApprovals: number;
  launchedCampaigns: number;
  selectedBudgetCents: number;
  totalPlannedBudgetCents: number;
  estimatedRegistrations: number;
  totalRegistrationGoal: number;
  goalProgressPercent: number;
}

export interface ChannelSlice {
  channel: ChannelKey;
  label: string;
  budgetCents: number;
  estimatedRegistrations: number;
  percentage: number;
  color: string;
}

export const CHANNEL_META: Record<ChannelKey, { label: string; color: string }> = {
  GOOGLE_SEARCH: { label: "Google Search", color: "#0f766e" }, // teal-700
  META: { label: "Meta", color: "#0d9488" }, // teal-600
  LINKEDIN: { label: "LinkedIn", color: "#0f172a" }, // slate-900
  RETARGETING: { label: "Retargeting", color: "#38bdf8" }, // sky-400
};

export function formatUsd(cents: number, showDecimals = false): string {
  const safeCents = Number.isFinite(cents) ? cents : 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(safeCents / 100);
}

export function formatEventDate(value?: string | Date): string {
  if (!value) return "Date not set";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "Date not set";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function deriveCampaignStatus(campaign: DashboardCampaign): CampaignLifecycleStatus {
  const raw = campaign.plan?.status?.toUpperCase();
  if (raw === "LAUNCHED") return "LAUNCHED";
  if (raw === "APPROVED") return "APPROVED";
  if (raw === "PROPOSED") return "PROPOSED";
  return "DRAFT";
}

export function hasPendingApproval(campaign: DashboardCampaign): boolean {
  const status = deriveCampaignStatus(campaign);
  if (status === "PROPOSED") return true;
  if (status === "APPROVED") {
    const assets = campaign.plan?.assets ?? [];
    if (assets.length === 0) return true;
    return assets.some((asset) => !asset.approvedAt);
  }
  return false;
}

export function getCampaignTotals(campaign: DashboardCampaign) {
  const options = campaign.plan?.options ?? [];
  return totals(options);
}

export function computeDashboardStats(campaigns: DashboardCampaign[]): DashboardStats {
  let pendingApprovals = 0;
  let launchedCampaigns = 0;
  let selectedBudgetCents = 0;
  let totalPlannedBudgetCents = 0;
  let estimatedRegistrations = 0;
  let totalRegistrationGoal = 0;

  for (const campaign of campaigns) {
    const status = deriveCampaignStatus(campaign);
    if (status === "LAUNCHED") {
      launchedCampaigns += 1;
    }
    if (hasPendingApproval(campaign)) {
      pendingApprovals += 1;
    }

    const campaignTotals = getCampaignTotals(campaign);
    selectedBudgetCents += campaignTotals.spend;
    estimatedRegistrations += campaignTotals.registrations;
    totalPlannedBudgetCents += Math.max(0, campaign.paidBudgetCents || 0);
    totalRegistrationGoal += Math.max(0, campaign.registrationGoal || 0);
  }

  const goalProgressPercent =
    totalRegistrationGoal > 0
      ? Math.round((estimatedRegistrations / totalRegistrationGoal) * 100)
      : 0;

  return {
    totalCampaigns: campaigns.length,
    pendingApprovals,
    launchedCampaigns,
    selectedBudgetCents,
    totalPlannedBudgetCents,
    estimatedRegistrations,
    totalRegistrationGoal,
    goalProgressPercent,
  };
}

export function computeBudgetDistribution(campaigns: DashboardCampaign[]): {
  totalBudgetCents: number;
  slices: ChannelSlice[];
} {
  const accumulator: Record<
    ChannelKey,
    { budgetCents: number; estimatedRegistrations: number }
  > = {
    GOOGLE_SEARCH: { budgetCents: 0, estimatedRegistrations: 0 },
    META: { budgetCents: 0, estimatedRegistrations: 0 },
    LINKEDIN: { budgetCents: 0, estimatedRegistrations: 0 },
    RETARGETING: { budgetCents: 0, estimatedRegistrations: 0 },
  };

  for (const campaign of campaigns) {
    const options = campaign.plan?.options ?? [];
    for (const option of options) {
      if (!option.selected) continue;
      const key = option.channel as ChannelKey;
      if (!accumulator[key]) continue;
      accumulator[key].budgetCents += Math.max(0, option.budgetCents || 0);
      accumulator[key].estimatedRegistrations += estimate(option);
    }
  }

  const totalBudgetCents = channels.reduce(
    (sum, key) => sum + accumulator[key].budgetCents,
    0
  );

  const slices: ChannelSlice[] = channels.map((channel) => {
    const budgetCents = accumulator[channel].budgetCents;
    const percentage =
      totalBudgetCents > 0 ? (budgetCents / totalBudgetCents) * 100 : 0;
    return {
      channel,
      label: CHANNEL_META[channel].label,
      budgetCents,
      estimatedRegistrations: accumulator[channel].estimatedRegistrations,
      percentage,
      color: CHANNEL_META[channel].color,
    };
  });

  return { totalBudgetCents, slices };
}

export function filterCampaigns(
  campaigns: DashboardCampaign[],
  query: string,
  statusFilter: CampaignStatusFilter
): DashboardCampaign[] {
  const normalizedQuery = query.trim().toLowerCase();

  return campaigns.filter((campaign) => {
    if (statusFilter !== "ALL" && deriveCampaignStatus(campaign) !== statusFilter) {
      return false;
    }

    if (!normalizedQuery) return true;

    const haystack = [campaign.title, campaign.program ?? "", campaign.eventType ?? ""]
      .join(" ")
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}
