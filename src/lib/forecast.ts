const rates = { GOOGLE_SEARCH: 4000, META: 2500, LINKEDIN: 8000, RETARGETING: 2000 };
export const channels = Object.keys(rates) as (keyof typeof rates)[];

export function recommend(b: { program: string; audience: string; eventType: string; paidBudgetCents: number }) {
  const copy = {
    GOOGLE_SEARCH: ["searching for " + b.program, "Reach people actively comparing programs."],
    META: ["interested in " + b.program, "Use a visual invitation to introduce the " + b.eventType + "."],
    LINKEDIN: ["exploring career development", "Explain how " + b.program + " fits professional goals."],
    RETARGETING: ["who visited the program page without registering", "Remind past visitors to finish registering for the " + b.eventType + "."]
  };
  return channels.map((channel, i) => ({
    channel, audience: b.audience + " · " + copy[channel][0], rationale: copy[channel][1],
    costPerRegistrationCents: rates[channel],
    budgetCents: Math.floor(b.paidBudgetCents / channels.length) + Number(i < b.paidBudgetCents % channels.length),
    selected: false
  }));
}

export type Option = ReturnType<typeof recommend>[number];
export const estimate = (o: Option) => Math.floor(o.budgetCents / o.costPerRegistrationCents);
export function totals(options: Option[]) {
  const chosen = options.filter(o => o.selected);
  return {
    spend: chosen.reduce((n,o) => n + o.budgetCents, 0),
    registrations: chosen.reduce((n,o) => n + estimate(o), 0)
  };
}
