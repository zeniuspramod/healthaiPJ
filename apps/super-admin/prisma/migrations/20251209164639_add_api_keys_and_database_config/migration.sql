-- AlterTable
ALTER TABLE "tenants" ADD COLUMN     "databaseHost" TEXT,
ADD COLUMN     "databaseName" TEXT,
ADD COLUMN     "databasePassword" TEXT,
ADD COLUMN     "databasePort" INTEGER,
ADD COLUMN     "databaseSSL" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "databaseUsername" TEXT,
ADD COLUMN     "tenantApiKeyCreatedAt" TIMESTAMP(3),
ADD COLUMN     "tenantApiKeyHash" TEXT,
ADD COLUMN     "tenantApiKeyLabel" TEXT,
ADD COLUMN     "tenantApiKeyLastUsedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "super_admin_api_keys" (
    "id" TEXT NOT NULL,
    "label" TEXT,
    "hashedKey" TEXT NOT NULL,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastUsedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "usageCount" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "super_admin_api_keys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "api_key_usage_logs" (
    "id" TEXT NOT NULL,
    "apiKeyId" TEXT NOT NULL,
    "endpoint" TEXT NOT NULL,
    "method" TEXT NOT NULL,
    "statusCode" INTEGER NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "api_key_usage_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "database_config_history" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "changedBy" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "changes" JSONB,
    "metadata" JSONB,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "database_config_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "super_admin_api_keys_hashedKey_key" ON "super_admin_api_keys"("hashedKey");

-- CreateIndex
CREATE INDEX "super_admin_api_keys_hashedKey_idx" ON "super_admin_api_keys"("hashedKey");

-- CreateIndex
CREATE INDEX "super_admin_api_keys_isActive_idx" ON "super_admin_api_keys"("isActive");

-- CreateIndex
CREATE INDEX "api_key_usage_logs_apiKeyId_idx" ON "api_key_usage_logs"("apiKeyId");

-- CreateIndex
CREATE INDEX "api_key_usage_logs_timestamp_idx" ON "api_key_usage_logs"("timestamp");

-- CreateIndex
CREATE INDEX "database_config_history_tenantId_idx" ON "database_config_history"("tenantId");

-- CreateIndex
CREATE INDEX "database_config_history_timestamp_idx" ON "database_config_history"("timestamp");

-- AddForeignKey
ALTER TABLE "super_admin_api_keys" ADD CONSTRAINT "super_admin_api_keys_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "super_admins"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_key_usage_logs" ADD CONSTRAINT "api_key_usage_logs_apiKeyId_fkey" FOREIGN KEY ("apiKeyId") REFERENCES "super_admin_api_keys"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "database_config_history" ADD CONSTRAINT "database_config_history_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "database_config_history" ADD CONSTRAINT "database_config_history_changedBy_fkey" FOREIGN KEY ("changedBy") REFERENCES "super_admins"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
