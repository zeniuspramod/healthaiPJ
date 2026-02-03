/*
  Warnings:

  - You are about to drop the column `practiceName` on the `tenant_config` table. All the data in the column will be lost.
  - Added the required column `superAdminApiKey` to the `tenant_config` table without a default value. This is not possible if the table is not empty.
  - Added the required column `superAdminApiUrl` to the `tenant_config` table without a default value. This is not possible if the table is not empty.
  - Added the required column `tenantName` to the `tenant_config` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "tenant_config" DROP COLUMN "practiceName",
ADD COLUMN     "appointmentDuration" INTEGER NOT NULL DEFAULT 30,
ADD COLUMN     "cachedIntegrations" JSONB,
ADD COLUMN     "cachedLicenses" JSONB,
ADD COLUMN     "databaseConnectionString" TEXT,
ADD COLUMN     "deploymentModel" TEXT NOT NULL DEFAULT 'shared',
ADD COLUMN     "lastIntegrationSync" TIMESTAMP(3),
ADD COLUMN     "lastLicenseSync" TIMESTAMP(3),
ADD COLUMN     "superAdminApiKey" TEXT NOT NULL,
ADD COLUMN     "superAdminApiUrl" TEXT NOT NULL,
ADD COLUMN     "tenantName" TEXT NOT NULL;
