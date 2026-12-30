import { test, expect } from "vitest";
import { recommend, totals } from "../src/lib/forecast";
import { changes } from "../src/lib/inputs";
const brief = { program:"MBA", audience:"Graduates", eventType:"Webinar", paidBudgetCents:400000 };
const all = recommend(brief).map(o => ({...o,selected:true}));
test("forecast floors each channel", () => expect(totals(all)).toEqual({spend:400000,registrations:127}));
test("unselected budgets do not count", () => expect(totals(recommend(brief))).toEqual({spend:0,registrations:0}));
test("split preserves spare cents", () => expect(recommend({...brief,paidBudgetCents:103}).map(o=>o.budgetCents)).toEqual([26,26,26,25]));
test("server rejects client rates", () => {
  const payload = { id:crypto.randomUUID(),version:1,options:all.map(({channel,selected,budgetCents})=>({channel,selected,budgetCents})) };
  expect(changes.safeParse(payload).success).toBe(true);
  expect(changes.safeParse({...payload,options:all}).success).toBe(false);
});
