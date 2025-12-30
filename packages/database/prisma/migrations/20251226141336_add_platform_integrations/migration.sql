-- CreateTable
CREATE TABLE "platform_integrations" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'inactive',
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "config" JSONB NOT NULL,
    "metadata" JSONB,
    "healthStatus" TEXT,
    "lastHealthCheck" TIMESTAMP(3),
    "usageStats" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT NOT NULL,

    CONSTRAINT "platform_integrations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "platform_integrations_category_idx" ON "platform_integrations"("category");

-- CreateIndex
CREATE INDEX "platform_integrations_status_idx" ON "platform_integrations"("status");

-- CreateIndex
CREATE INDEX "platform_integrations_isPrimary_idx" ON "platform_integrations"("isPrimary");

-- CreateIndex
CREATE INDEX "platform_integrations_createdBy_idx" ON "platform_integrations"("createdBy");

-- CreateIndex
CREATE UNIQUE INDEX "platform_integrations_provider_name_key" ON "platform_integrations"("provider", "name");

-- AddForeignKey
ALTER TABLE "platform_integrations" ADD CONSTRAINT "platform_integrations_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "super_admins"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
