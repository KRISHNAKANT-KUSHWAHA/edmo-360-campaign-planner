-- CreateEnum
CREATE TYPE "Role" AS ENUM ('MARKETING', 'ADMISSIONS');

-- CreateEnum
CREATE TYPE "PlanStatus" AS ENUM ('PROPOSED', 'APPROVED', 'LAUNCHED');

-- CreateEnum
CREATE TYPE "Channel" AS ENUM ('GOOGLE_SEARCH', 'META', 'LINKEDIN', 'RETARGETING');

-- CreateEnum
CREATE TYPE "AssetKind" AS ENUM ('AD', 'LANDING_PAGE', 'REGISTRATION_FORM');

-- CreateEnum
CREATE TYPE "Action" AS ENUM ('BRIEF_CREATED', 'BRIEF_EDITED', 'PLAN_GENERATED', 'OPTION_EDITED', 'PLAN_APPROVED', 'ASSET_GENERATED', 'ASSET_EDITED', 'ASSET_REGENERATED', 'ASSET_APPROVED', 'LAUNCHED');

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CampaignBrief" (
    "id" UUID NOT NULL,
    "creatorId" UUID NOT NULL,
    "eventType" TEXT NOT NULL,
    "program" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "startsAt" TIMESTAMPTZ(3) NOT NULL,
    "timeZone" TEXT NOT NULL,
    "audience" TEXT NOT NULL,
    "registrationGoal" INTEGER NOT NULL,
    "paidBudgetCents" INTEGER NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "CampaignBrief_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CampaignPlan" (
    "briefId" UUID NOT NULL,
    "status" "PlanStatus" NOT NULL DEFAULT 'PROPOSED',
    "approvedAt" TIMESTAMPTZ(3),
    "launchedAt" TIMESTAMPTZ(3),
    "launchManifest" JSONB,

    CONSTRAINT "CampaignPlan_pkey" PRIMARY KEY ("briefId")
);

-- CreateTable
CREATE TABLE "CampaignOption" (
    "briefId" UUID NOT NULL,
    "channel" "Channel" NOT NULL,
    "audience" TEXT NOT NULL,
    "rationale" TEXT NOT NULL,
    "budgetCents" INTEGER NOT NULL,
    "costPerRegistrationCents" INTEGER NOT NULL,
    "selected" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "CampaignOption_pkey" PRIMARY KEY ("briefId","channel")
);

-- CreateTable
CREATE TABLE "Asset" (
    "id" UUID NOT NULL,
    "briefId" UUID NOT NULL,
    "kind" "AssetKind" NOT NULL,
    "channel" "Channel",
    "content" JSONB NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "approvedRevision" INTEGER,
    "approvedAt" TIMESTAMPTZ(3),
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Asset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" BIGSERIAL NOT NULL,
    "briefId" UUID NOT NULL,
    "actorId" UUID NOT NULL,
    "action" "Action" NOT NULL,
    "target" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "details" JSONB NOT NULL,
    "occurredAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "CampaignBrief_createdAt_idx" ON "CampaignBrief"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Asset_briefId_channel_key" ON "Asset"("briefId", "channel");

-- CreateIndex
CREATE INDEX "AuditLog_briefId_id_idx" ON "AuditLog"("briefId", "id");

-- AddForeignKey
ALTER TABLE "CampaignBrief" ADD CONSTRAINT "CampaignBrief_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignPlan" ADD CONSTRAINT "CampaignPlan_briefId_fkey" FOREIGN KEY ("briefId") REFERENCES "CampaignBrief"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignOption" ADD CONSTRAINT "CampaignOption_briefId_fkey" FOREIGN KEY ("briefId") REFERENCES "CampaignPlan"("briefId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Asset" ADD CONSTRAINT "Asset_briefId_fkey" FOREIGN KEY ("briefId") REFERENCES "CampaignPlan"("briefId") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Asset" ADD CONSTRAINT "Asset_briefId_channel_fkey" FOREIGN KEY ("briefId", "channel") REFERENCES "CampaignOption"("briefId", "channel") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_briefId_fkey" FOREIGN KEY ("briefId") REFERENCES "CampaignBrief"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
-- Additional PostgreSQL invariants. Preserve these in future migrations.
CREATE UNIQUE INDEX "one_shared_asset_per_kind" ON "Asset" ("briefId", "kind") WHERE "channel" IS NULL;

ALTER TABLE "CampaignBrief" ADD CHECK ("registrationGoal" > 0 AND "paidBudgetCents" > 0 AND "version" > 0);
ALTER TABLE "CampaignOption" ADD CHECK ("budgetCents" >= 0 AND "costPerRegistrationCents" > 0);
ALTER TABLE "Asset" ADD CHECK (
  ("kind" = 'AD') = ("channel" IS NOT NULL)
  AND "revision" > 0
  AND ("approvedAt" IS NULL) = ("approvedRevision" IS NULL)
  AND ("approvedRevision" IS NULL OR "approvedRevision" = "revision")
);
ALTER TABLE "CampaignPlan" ADD CHECK (
  ("status" = 'PROPOSED') = ("approvedAt" IS NULL)
  AND ("status" = 'LAUNCHED') = ("launchedAt" IS NOT NULL)
  AND ("status" = 'LAUNCHED') = ("launchManifest" IS NOT NULL)
);
