-- CreateTable
CREATE TABLE "email_provider_configs" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL DEFAULT 'resend',
    "api_key_encrypted" TEXT NOT NULL,
    "from_email" TEXT NOT NULL,
    "from_name" TEXT NOT NULL,
    "reply_to_email" TEXT,
    "email_sending_enabled" BOOLEAN NOT NULL DEFAULT true,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "created_by" TEXT NOT NULL,
    "last_tested_at" TIMESTAMP(3),
    "last_test_result" JSONB,

    CONSTRAINT "email_provider_configs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "email_provider_configs_provider_idx" ON "email_provider_configs"("provider");

-- CreateIndex
CREATE INDEX "email_provider_configs_is_active_idx" ON "email_provider_configs"("is_active");

-- CreateIndex
CREATE INDEX "email_provider_configs_created_by_idx" ON "email_provider_configs"("created_by");

-- AddForeignKey
ALTER TABLE "email_provider_configs" ADD CONSTRAINT "email_provider_configs_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "super_admins"("id") ON DELETE RESTRICT ON UPDATE CASCADE;