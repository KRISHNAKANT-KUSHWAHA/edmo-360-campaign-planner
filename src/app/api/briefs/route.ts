import { plannerAccess } from "../../../auth";
import { db } from "../../../lib/db";
import { body, briefInput, changes } from "../../../lib/inputs";
import { recommendations } from "../../../lib/generator";

const include = { plan: { include: { options: true, assets: true } } };
const invalid = (error: string, status = 422) => Response.json({ error }, { status });

export async function POST(req: Request) {
  const access = await plannerAccess();
  if (access.status !== 200) return new Response(null, { status: access.status });
  const parsed = briefInput.safeParse(await body(req));
  if (!parsed.success) return invalid(parsed.error.issues[0].message);
  const actorId = access.user.id;
  const {source,options} = await recommendations(parsed.data);
  const brief = await db.campaignBrief.create({
    data: {
      ...parsed.data, creatorId: actorId,
      plan: { create: { options: { create: options } } },
      events: { create: [
        { actorId, action: "BRIEF_CREATED", target: "brief", version: 1, details: parsed.data },
        { actorId, action: "PLAN_GENERATED", target: "plan", version: 1, details: { options, source } }
      ] }
    }, include
  });
  return Response.json(brief, { status: 201 });
}

export async function PATCH(req: Request) {
  const access = await plannerAccess();
  if (access.status !== 200) return new Response(null, { status: access.status });
  const parsed = changes.safeParse(await body(req));
  if (!parsed.success) return invalid("Invalid channel selections or budgets.");
  const { id, version, options } = parsed.data;
  const current = await db.campaignBrief.findUnique({ where: { id }, include });
  if (!current) return invalid("Brief not found", 404);
  if (current.version !== version || current.plan?.status !== "PROPOSED")
    return invalid("Plan changed. Reload before editing.", 409);
  const selected = options.filter(o => o.selected);
  if (selected.some(o => !o.budgetCents) ||
      selected.reduce((n,o) => n + o.budgetCents, 0) > current.paidBudgetCents)
    return invalid("Check selected budgets against the spending limit.");
  const updates = options.flatMap(after => {
    const before = current.plan.options.find(o => o.channel === after.channel);
    return before && (before.selected !== after.selected || before.budgetCents !== after.budgetCents)
      ? [{ before, after }] : [];
  });
  if (!updates.length) return Response.json(current);
  try {
    return Response.json(await db.campaignBrief.update({
      where: { id, version, plan: { is: { status: "PROPOSED" } } },
      data: {
        version: { increment: 1 },
        plan: { update: { options: { update: updates.map(({ after: {channel, ...data} }) => ({
          where: { briefId_channel: { briefId: id, channel } }, data
        })) } } },
        events: { create: updates.map(({before, after}) => ({
          actorId: access.user.id, action: "OPTION_EDITED" as const, target: after.channel,
          version: version + 1, details: { before, after }
        })) }
      }, include
    }));
  } catch (err) {
    if (err?.code === "P2025") return invalid("Plan changed. Reload before editing.", 409);
    throw err;
  }
}

export async function GET() {
  const access = await plannerAccess();
  if (access.status !== 200) return new Response(null, { status: access.status });
  return Response.json(await db.campaignBrief.findMany({
    orderBy: { createdAt: "desc" }, include
  }), { headers: { "Cache-Control": "private, no-store" } });
}

