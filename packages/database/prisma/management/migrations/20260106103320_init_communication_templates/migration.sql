/*
  Warnings:

  - You are about to drop the `global_whatsapp_templates` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `tenant_admin_temporary_passwords` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "tenant_admin_temporary_passwords" DROP CONSTRAINT "tenant_admin_temporary_passwords_createdBy_fkey";

-- DropForeignKey
ALTER TABLE "tenant_admin_temporary_passwords" DROP CONSTRAINT "tenant_admin_temporary_passwords_tenantId_fkey";

-- AlterTable
ALTER TABLE "platform_campaign_messages" ADD COLUMN     "leadId" TEXT,
ALTER COLUMN "tenantId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "platform_campaign_steps" ADD COLUMN     "templateId" TEXT;

-- AlterTable
ALTER TABLE "platform_campaigns" ADD COLUMN     "targetType" TEXT NOT NULL DEFAULT 'tenant';

-- DropTable
DROP TABLE "global_whatsapp_templates";

-- DropTable
DROP TABLE "tenant_admin_temporary_passwords";

-- CreateTable
CREATE TABLE "verification_tokens" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,
    "type" TEXT NOT NULL,
    "tenantId" TEXT,
    "userId" TEXT,
    "isUsed" BOOLEAN NOT NULL DEFAULT false,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,

    CONSTRAINT "verification_tokens_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "communication_templates" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'en',
    "subject" TEXT,
    "content" TEXT NOT NULL,
    "header" TEXT,
    "footer" TEXT,
    "metadata" JSONB,
    "variables" TEXT[],
    "description" TEXT,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "isShared" BOOLEAN NOT NULL DEFAULT false,
    "isRecommended" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "communication_templates_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "verification_tokens_token_key" ON "verification_tokens"("token");

-- CreateIndex
CREATE INDEX "verification_tokens_tenantId_idx" ON "verification_tokens"("tenantId");

-- CreateIndex
CREATE INDEX "verification_tokens_identifier_idx" ON "verification_tokens"("identifier");

-- CreateIndex
CREATE INDEX "verification_tokens_expires_idx" ON "verification_tokens"("expires");

-- CreateIndex
CREATE INDEX "verification_tokens_isUsed_idx" ON "verification_tokens"("isUsed");

-- CreateIndex
CREATE UNIQUE INDEX "verification_tokens_identifier_token_key" ON "verification_tokens"("identifier", "token");

-- CreateIndex
CREATE INDEX "communication_templates_type_idx" ON "communication_templates"("type");

-- CreateIndex
CREATE INDEX "communication_templates_category_idx" ON "communication_templates"("category");

-- CreateIndex
CREATE INDEX "communication_templates_isSystem_idx" ON "communication_templates"("isSystem");

-- CreateIndex
CREATE INDEX "communication_templates_isShared_idx" ON "communication_templates"("isShared");

-- CreateIndex
CREATE INDEX "platform_campaign_enrollments_leadId_idx" ON "platform_campaign_enrollments"("leadId");

-- CreateIndex
CREATE INDEX "platform_campaign_messages_leadId_idx" ON "platform_campaign_messages"("leadId");

-- CreateIndex
CREATE INDEX "platform_campaign_steps_templateId_idx" ON "platform_campaign_steps"("templateId");

-- AddForeignKey
ALTER TABLE "verification_tokens" ADD CONSTRAINT "verification_tokens_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "verification_tokens" ADD CONSTRAINT "verification_tokens_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "super_admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_campaign_steps" ADD CONSTRAINT "platform_campaign_steps_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "communication_templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;
