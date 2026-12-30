import {test,expect} from "vitest";
import {draftBatch,recommendations} from "../src/lib/generator";
import type {CampaignBrief} from "@prisma/client";
test.skipIf(process.env.RUN_PROVIDER_CHECK!=="1")("OpenRouter generates fictional recommendations and drafts", async()=>{
  const brief={program:"Online MBA",eventType:"Webinar",title:"Online MBA webinar",audience:"Prospective students",timeZone:"UTC",startsAt:new Date(Date.now()+864000000),paidBudgetCents:400000} as CampaignBrief;
  const result=await Promise.all([recommendations(brief),draftBatch(brief,[{kind:"AD",channel:"GOOGLE_SEARCH"},{kind:"REGISTRATION_FORM",channel:null},{kind:"LANDING_PAGE",channel:null}],1)]);
  expect(result.map(r=>r.source)).toEqual(["OpenRouter","OpenRouter"]);
},118000);
