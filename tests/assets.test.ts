import {test,expect} from "vitest";
import {problem,ready,targets,type Target} from "../src/lib/assets";
import type {Asset,CampaignOption} from "@prisma/client";
const ad:Target={kind:"AD",channel:"GOOGLE_SEARCH"};
const content={headline:"a".repeat(30),description:"b".repeat(90)};
test("inclusive Google limits",()=>expect(problem(ad,content)).toBeUndefined());
for(const key of ["headline","description"] as const)
  test("reject long "+key,()=>expect(problem(ad,{...content,[key]:content[key]+"!"})).toMatch(/exceeds/));
for(const headline of ["Guaranteed admission","100% placement","You will be hired"])
  test("block "+headline,()=>expect(problem(ad,{...content,headline})).toMatch(/promises/));
test("require email consent",()=>expect(problem({kind:"REGISTRATION_FORM",channel:null},{title:"Attend",emailLabel:"Email",consentLabel:""})).toMatch(/consent/));
test("no empty plan",()=>expect(targets([],100)).toEqual([]));
test("block overspend",()=>expect(targets([{selected:true,budgetCents:101} as CampaignOption],100)).toEqual([]));
const approved: Asset = {...ad,id:crypto.randomUUID(),briefId:crypto.randomUUID(),updatedAt:new Date(),content,approvedAt:new Date(),revision:1,approvedRevision:1};
test("require each asset",()=>expect(ready([ad],[])).toBe(false));
test("edited revision blocks launch",()=>expect(ready([ad],[{...approved,revision:2}])).toBe(false));
test("approved current revision passes",()=>expect(ready([ad],[approved])).toBe(true));
