import {test,expect,vi,afterEach,beforeEach} from "vitest";
import {propose,sample,type ChatContext} from "../src/lib/chat";
import {recommend} from "../src/lib/forecast";
import {draftBatch,recommendations} from "../src/lib/generator";
import type {CampaignBrief,Asset} from "@prisma/client";
beforeEach(()=>vi.stubEnv("OPENROUTER_API_KEY",""));
const now=new Date(2028,11,10);
const b={...propose(sample,undefined,now).data,startsAt:new Date(2029,0,14)} as CampaignBrief;
const ctx:ChatContext={title:b.title,plan:{status:"PROPOSED",options:recommend(b),assets:[]}};
test("assignment chat example rolls over year and uses cents",()=>{
  const p=propose(sample,undefined,now);
  expect(p.data).toMatchObject({program:"Online MBA",paidBudgetCents:400000});
  expect(new Date(String(p.data.startsAt)).getFullYear()).toBe(2029);
});
test("invalid calendar dates rejected",()=>expect(()=>propose(sample.replace("Jan 14","Feb 31"))).toThrow());
test("chat preview cannot mutate saved selections",()=>{
  expect(propose("Select all",ctx).action).toBe("options");
  expect(()=>propose("approve plan",ctx)).toThrow();
});
test("plan approval is separate from launch",()=>{
  const plan={...ctx.plan,options:ctx.plan.options.map(o=>({...o,selected:true}))};
  expect(propose("approve plan",{...ctx,plan}).action).toBe("generate");
  expect(()=>propose("launch",{...ctx,plan})).toThrow();
});
test("chat cannot launch stale assets",()=>{
  const plan={...ctx.plan,status:"APPROVED",assets:[{revision:2,approvedRevision:1} as Asset]};
  expect(()=>propose("launch",{...ctx,plan})).toThrow();
});
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
test("no key never calls external service",async()=>{
  vi.stubEnv("GEMINI_API_KEY","");
  vi.stubEnv("LLM_API_KEY","");
  const fetch=vi.fn();vi.stubGlobal("fetch",fetch);
  expect((await recommendations(b)).source).toBe("Templates");
  expect(fetch).not.toHaveBeenCalled();
});
test("OpenRouter takes precedence and returns validated copy",async()=>{
  vi.stubEnv("OPENROUTER_API_KEY","test-router");
  vi.stubEnv("GEMINI_API_KEY","test-gemini");
  const rows=[{headline:"Explore MBA",description:"Register today"}];
  const fetch=vi.fn(async()=>Response.json({choices:[{message:{content:JSON.stringify({rows})}}]}));
  vi.stubGlobal("fetch",fetch);
  expect(await draftBatch(b,[{kind:"AD",channel:"GOOGLE_SEARCH"}],1)).toEqual({source:"OpenRouter",rows});
  expect(fetch).toHaveBeenCalledWith("https://openrouter.ai/api/v1/chat/completions",expect.objectContaining({
    headers:expect.objectContaining({Authorization:"Bearer test-router"})
  }));
});
function mockGemini(content:unknown) {
  vi.stubEnv("GEMINI_API_KEY","test-only");
  vi.stubGlobal("fetch",vi.fn(async()=>Response.json({candidates:[{content:{parts:[{text:JSON.stringify([content])}]}}]})));
}
test("valid provider copy accepted",async()=>{
  mockGemini({headline:"MBA webinar",description:"Learn about the program."});
  expect((await draftBatch(b,[{kind:"AD",channel:"GOOGLE_SEARCH"}],1)).source).toBe("Gemini");
});
test("unsafe provider copy falls back",async()=>{
  mockGemini({headline:"Guaranteed admission",description:"Sign up"});
  expect((await draftBatch(b,[{kind:"AD",channel:"GOOGLE_SEARCH"}],1)).source).toBe("Template fallback");
});
test("plain dollar amounts and time survive chat parsing",()=>{
  const p=propose("Plan a webinar for MBA on Jan 14 at 3 pm with $4000",undefined,now);
  expect(p.data.paidBudgetCents).toBe(400000);
  expect(new Date(String(p.data.startsAt)).getHours()).toBe(15);
});
test("provider rate limits fall back with alternate environment name",async()=>{
  vi.stubEnv("GEMINI_API_KEY","");
  vi.stubEnv("LLM_API_KEY","mock");
  const fetch=vi.fn(async()=>new Response(null,{status:429}));
  vi.stubGlobal("fetch",fetch);
  expect((await recommendations(b)).source).toBe("Template fallback");
  expect(fetch).toHaveBeenCalledOnce();
});
test("chat resolves named drafts for approval, edits and regeneration",()=>{
  const asset:Asset={kind:"AD",id:"a",channel:"GOOGLE_SEARCH",revision:1,content:{headline:"Explore",description:"Register"},
    updatedAt:now,briefId:"test",approvedAt:null,approvedRevision:null};
  const plan={...ctx.plan,status:"APPROVED",assets:[asset]};
  for(const command of ["Approve Google Search ad","Regenerate Google","Edit Google headline: Explore MBA"])
    expect(propose(command,{...ctx,plan}).data.assetId).toBe("a");
});
