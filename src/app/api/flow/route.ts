import { z } from "zod";
import { plannerAccess } from "../../../auth";
import { db } from "../../../lib/db";
import { body } from "../../../lib/inputs";
import { contentSchema, matches, problem, ready, targets } from "../../../lib/assets";
import type { Prisma, Action } from "@prisma/client";

import { draftBatch } from "../../../lib/generator";
const base = {id:z.uuid(),version:z.int32().positive()};
const command = z.discriminatedUnion("action",[
  z.strictObject({...base,action:z.literal("generate")}),
  z.strictObject({...base,action:z.literal("launch"),confirmed:z.literal(true)}),
  z.strictObject({...base,assetId:z.uuid(),action:z.literal("edit"),content:contentSchema}),
  z.strictObject({...base,assetId:z.uuid(),action:z.enum(["approve","regenerate"])})
]);
const include = {plan:{include:{options:true,assets:true}}};
const invalid = (error:string,status=422) => Response.json({error},{status});
export async function POST(req:Request) {
  const access = await plannerAccess();
  if (access.status !== 200) return new Response(null,{status:access.status});
  const parsed = command.safeParse(await body(req));
  if (!parsed.success) return invalid("Check the request and confirm launch if applicable.");
  const c = parsed.data;
  const b = await db.campaignBrief.findUnique({where:{id:c.id},include});
  if (!b?.plan) return invalid("Plan not found.",404);
  const p = b.plan;
  const conflict = () => invalid("Plan changed or locked. Reload the planner.",409);
  if (b.version !== c.version || p.status !== (c.action === "generate" ? "PROPOSED" : "APPROVED")) return conflict();
  const expected = targets(p.options,b.paidBudgetCents);
  if (!expected.length) return invalid("Save at least one funded channel within budget.");
  const now = new Date();
  const change: Prisma.CampaignPlanUpdateWithoutBriefInput = {};
  const events: Prisma.AuditLogUncheckedCreateWithoutBriefInput[] = [];
  function log(action:Action,target:string,details:Prisma.InputJsonObject) {
    events.push({actorId:access.user.id,version:b.version+1,action,target,details});
  }
  if (c.action === "generate") {
    change.status = "APPROVED";
    change.approvedAt = now;
    log("PLAN_APPROVED","plan",{channels:expected.map(t=>t.channel).filter(Boolean)});
    const {rows,source} = await draftBatch(b,expected,1);
    change.assets = {create:expected.map((t,i) => {
      const id = crypto.randomUUID();
      const content = rows[i];
      log("ASSET_GENERATED",id,{...t,content,revision:1,source});
      return {...t,id,content};
    })};
  } else if (c.action === "launch") {
    if (!ready(expected,p.assets)) return invalid("Approve every required draft before launch.");
    const manifest = {
      channels:p.options.filter(o=>o.selected).map(o=>({channel:o.channel,budgetCents:o.budgetCents,registrations:Math.floor(o.budgetCents/o.costPerRegistrationCents)})),
      assets:p.assets.map(({id,kind,channel,revision,content})=>({id,kind,channel,revision,content}))
    };
    change.status = "LAUNCHED";
    change.launchedAt = now;
    change.launchManifest = manifest;
    log("LAUNCHED","plan",manifest);
  } else {
    const a = p.assets.find(a=>a.id===c.assetId);
    if (!a) return invalid("Draft not found.",404);
    if (c.action === "approve") {
      const error = problem(a,a.content as Record<string,string>);
      if (error) return invalid(error);
      if (a.approvedAt) return conflict();
      change.assets = {update:{where:{id:a.id},data:{approvedAt:now,approvedRevision:a.revision}}};
      log("ASSET_APPROVED",a.id,{revision:a.revision});
    } else {
      const revision = a.revision+1;
      const {rows:[content],source} = c.action === "edit" ? {rows:[c.content],source:"Manual"} : await draftBatch(b,[a],revision);
      if (!matches(a,content)) return invalid("Invalid fields for this draft.");
      change.assets = {update:{where:{id:a.id},data:{content,revision,approvedAt:null,approvedRevision:null}}};
      log(c.action === "edit" ? "ASSET_EDITED":"ASSET_REGENERATED",a.id,{before:a.content,after:content,revision,source});
    }
  }
  try {
    const result = await db.campaignBrief.update({
      where:{id:b.id,version:c.version},
      data:{version:{increment:1},plan:{update:change},events:{create:events}},include
    });
    return Response.json(result);
  } catch (e) {
    if (e?.code === "P2025") return conflict();
    throw e;
  }
}
