import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import { test, expect } from "vitest";

test("migration enforces role, budget and shared asset constraints", async () => {
  const db = new PGlite();
  try {
    await db.exec(readFileSync("prisma/migrations/20261230000000_init/migration.sql", "utf8"));
    const id = "'00000000-0000-4000-8000-000000000001'";
    const insert = (role: string) => db.exec(`INSERT INTO "User" ("id","email","passwordHash","role") VALUES (${id},'marketing@example.edu','fixture','${role}')`);
    await expect(insert("ADMIN")).rejects.toMatchObject({code:"22P02"});
    await insert("MARKETING");
    await db.exec(`INSERT INTO "CampaignBrief" ("id","creatorId","eventType","program","title","startsAt","timeZone","audience","registrationGoal","paidBudgetCents","updatedAt")
      VALUES (${id},${id},'Webinar','MBA','Welcome',now(),'UTC','Students',100,400000,now());
      INSERT INTO "CampaignPlan" ("briefId") VALUES (${id});`);
    await expect(db.exec('UPDATE "CampaignBrief" SET "paidBudgetCents" = -1')).rejects.toMatchObject({code:"23514"});
    const page = () => db.exec(`INSERT INTO "Asset" ("id","briefId","kind","content","updatedAt") VALUES (gen_random_uuid(),${id},'LANDING_PAGE','{}',now())`);
    await page();
    await expect(page()).rejects.toMatchObject({code:"23505"});
  } finally { await db.close(); }
}, 60000);
