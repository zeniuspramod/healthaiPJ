/*
  Warnings:

  - You are about to drop the column `features` on the `subscription_plans` table. All the data in the column will be lost.
  - You are about to drop the column `isActive` on the `subscription_plans` table. All the data in the column will be lost.
  - Added the required column `planType` to the `subscription_plans` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "subscription_plans_isActive_idx";

-- AlterTable
-- Add planType with a temporary default value
ALTER TABLE "subscription_plans" DROP COLUMN "features",
DROP COLUMN "isActive",
ADD COLUMN     "planType" TEXT NOT NULL DEFAULT 'basic',
ALTER COLUMN "description" DROP NOT NULL;

-- Update existing rows to set planType based on name or other criteria
-- This is a best-effort mapping for existing data
UPDATE "subscription_plans" 
SET "planType" = CASE 
  WHEN LOWER(name) LIKE '%free%' THEN 'free'
  WHEN LOWER(name) LIKE '%enterprise%' THEN 'enterprise'
  WHEN LOWER(name) LIKE '%professional%' OR LOWER(name) LIKE '%pro%' THEN 'professional'
  ELSE 'basic'
END;

-- Remove the default value now that existing rows have been updated
ALTER TABLE "subscription_plans" ALTER COLUMN "planType" DROP DEFAULT;

-- AlterTable
ALTER TABLE "subscriptions" ADD COLUMN     "planId" TEXT;

-- CreateTable
CREATE TABLE "subscription_plan_licenses" (
    "id" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "licenseTypeId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "subscription_plan_licenses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "subscription_plan_licenses_planId_idx" ON "subscription_plan_licenses"("planId");

-- CreateIndex
CREATE INDEX "subscription_plan_licenses_licenseTypeId_idx" ON "subscription_plan_licenses"("licenseTypeId");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_plan_licenses_planId_licenseTypeId_key" ON "subscription_plan_licenses"("planId", "licenseTypeId");

-- CreateIndex
CREATE INDEX "subscription_plans_planType_idx" ON "subscription_plans"("planType");

-- CreateIndex
CREATE INDEX "subscriptions_planId_idx" ON "subscriptions"("planId");

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_planId_fkey" FOREIGN KEY ("planId") REFERENCES "subscription_plans"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_plan_licenses" ADD CONSTRAINT "subscription_plan_licenses_planId_fkey" FOREIGN KEY ("planId") REFERENCES "subscription_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_plan_licenses" ADD CONSTRAINT "subscription_plan_licenses_licenseTypeId_fkey" FOREIGN KEY ("licenseTypeId") REFERENCES "license_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
