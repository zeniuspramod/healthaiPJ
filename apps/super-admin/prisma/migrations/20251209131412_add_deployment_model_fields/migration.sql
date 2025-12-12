-- AlterTable
ALTER TABLE "tenants" ADD COLUMN     "dedicatedDatabaseUrl" TEXT,
ADD COLUMN     "deploymentModel" TEXT NOT NULL DEFAULT 'shared',
ADD COLUMN     "patientPortalUrl" TEXT,
ADD COLUMN     "tenantPortalUrl" TEXT;

-- CreateIndex
CREATE INDEX "tenants_deploymentModel_idx" ON "tenants"("deploymentModel");
