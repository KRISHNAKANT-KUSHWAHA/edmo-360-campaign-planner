import type { Asset, CampaignBrief, Channel, CampaignOption } from "@prisma/client";
import { z } from "zod";

export const fields = {
  AD: ["headline","description"],
  LANDING_PAGE: ["heading","body","callToAction"],
  REGISTRATION_FORM: ["title","emailLabel","consentLabel"]
};
export const limits = {
  GOOGLE_SEARCH: [30,90], META: [40,125], LINKEDIN: [70,150], RETARGETING: [40,125]
};
export type Target = Pick<Asset,"kind"|"channel">;
export function targets(options: CampaignOption[], budget: number): Target[] {
  const selected = options.filter(o => o.selected);
  if (!selected.length || selected.some(o => o.budgetCents <= 0) ||
    selected.reduce((n,o) => n+o.budgetCents,0) > budget) return [];
  return [...selected.map(o => ({kind:"AD" as const,channel:o.channel})),
    {kind:"LANDING_PAGE",channel:null},{kind:"REGISTRATION_FORM",channel:null}];
}

type Content = Record<string,string>;
const text = z.string().max(5000);
export const contentSchema = z.union([
  z.strictObject({headline:text,description:text}),
  z.strictObject({heading:text,body:text,callToAction:text}),
  z.strictObject({title:text,emailLabel:text,consentLabel:text})
]);
export function matches(target: Target, content: Content) {
  return contentSchema.safeParse(content).success && fields[target.kind].every(k => typeof content[k] === "string");
}

const promises = /\b(guarantee[ds]?|guaranteeing|assured|assure[ds]?|100\s*(%|percent)|automatic admission|(?:will|ll) (?:be |get )?(?:admitted|accepted|hired|a job|admission|placed|land a job)|we promise|certain admission|job security guaranteed)\b|100\s*%/i;
export function promisesOutcome(value:string) {
  return promises.test(value.normalize("NFKC").replace(/[^\p{L}\p{N}%]+/gu," "));
}
export function problem(target: Target, content: Content) {
  if (!matches(target,content)) return "Invalid draft fields.";
  if (target.kind === "REGISTRATION_FORM" && !content.consentLabel.trim())
    return "Add an email consent checkbox.";
  for (const [i,key] of fields[target.kind].entries()) {
    const value = content[key];
    if (!value.trim()) return "Complete the " + key + " field.";
    if (target.channel && [...value].length > limits[target.channel][i])
      return key + " exceeds " + limits[target.channel][i] + " characters.";
    if (promisesOutcome(value))
      return "Remove admission or outcome promises from " + key + ".";
  }
  if (target.kind === "REGISTRATION_FORM" && !/\be-?mail(s)?\b/i.test(content.consentLabel))
    return "Mention email explicitly in the consent label.";
}

export function ready(expected: Target[], assets: Asset[]) {
  return expected.length > 0 && expected.length === assets.length && expected.every(t => {
    const a = assets.find(a => a.kind === t.kind && a.channel === t.channel);
    return a && a.approvedRevision === a.revision && !!a.approvedAt && !problem(a,a.content as Content);
  });
}

export interface TextGenerator {
  draft(b: CampaignBrief, t: Target, revision: number): Content;
}
const intros: Record<Channel,string[]> = {
  GOOGLE_SEARCH:["Explore","Discover"], META:["Join us for","Get to know"],
  LINKEDIN:["Build skills with","Learn about"], RETARGETING:["Revisit","Still considering"]
};
export const templates: TextGenerator = {
  draft(b,t,revision): Content {
    const alt = revision % 2 === 0;
    const when = b.startsAt.toLocaleString("en-US",{timeZone:b.timeZone,dateStyle:"medium",timeStyle:"short"}) + " " + b.timeZone;
    if (t.channel) {
      const headline = intros[t.channel][Number(alt)] + " " + b.program;
      return { headline: [...headline].length <= limits[t.channel][0] ? headline : alt ? "Explore our programs" : "Meet our admissions team",
        description: alt ? "Bring your questions to our " + b.eventType + ". Register today." : "Join our " + b.eventType + " on " + when + ". Save your spot." };
    }
    if (t.kind === "LANDING_PAGE") return {
      heading: alt ? "Explore " + b.program : b.title,
      body: "Connected University invites " + b.audience + " to our " + b.eventType + " on " + when + ". Learn about " + b.program + " and ask questions.",
      callToAction: alt ? "Save my place" : "Register now"
    };
    return { title: (alt ? "Save your spot for " : "Register for ") + b.title,
      emailLabel:"Email address",consentLabel:"I agree to receive event updates by email from Connected University." };
  }
};
