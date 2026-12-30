import { z } from "zod";
import { channels } from "./forecast";

const field = z.string().trim().min(1).max(500);
const integer = z.int32().positive();
export const briefInput = z.strictObject({
  eventType: field, program: field, title: field, audience: field.max(2000),
  startsAt: z.iso.datetime().refine(s => Date.parse(s) > Date.now(), "Choose a future date"),
  timeZone: field.refine(timeZone => {
    try { new Intl.DateTimeFormat("en", { timeZone }); return true; } catch { return false; }
  }, "Invalid time zone"),
  paidBudgetCents: integer, registrationGoal: integer
});
export const changes = z.strictObject({
  id: z.uuid(), version: integer,
  options: z.array(z.strictObject({
    channel: z.enum(channels), selected: z.boolean(), budgetCents: z.int32().nonnegative()
  })).length(channels.length).refine(rows => new Set(rows.map(o => o.channel)).size === channels.length)
});

function getRequestOrigin(req: Request): string {
  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || req.headers.get("host")?.trim();
  const proto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  if (host && proto) {
    return `${proto}://${host}`;
  }
  return new URL(req.url).origin;
}

export async function body(req: Request) {
  const requestOrigin = getRequestOrigin(req);
  const configuredOrigin = process.env.AUTH_URL
    ? (() => { try { return new URL(process.env.AUTH_URL).origin; } catch { return null; } })()
    : null;
  const originHeader = req.headers.get("origin");
  const isSameOrigin = originHeader === requestOrigin || (configuredOrigin !== null && originHeader === configuredOrigin);
  if (!isSameOrigin ||
      req.headers.get("content-type")?.split(";")[0]?.trim() !== "application/json") return null;
  return req.json().catch(() => null);
}
