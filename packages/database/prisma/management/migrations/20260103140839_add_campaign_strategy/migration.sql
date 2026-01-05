-- AlterTable
ALTER TABLE "platform_campaigns" ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "triggerEvent" TEXT,
ADD COLUMN     "triggerType" TEXT NOT NULL DEFAULT 'manual';

-- CreateTable
CREATE TABLE "auth_identities" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT,
    "isEmailVerified" BOOLEAN NOT NULL DEFAULT false,
    "isPhoneVerified" BOOLEAN NOT NULL DEFAULT false,
    "phone" TEXT,
    "mfaEnabled" BOOLEAN NOT NULL DEFAULT false,
    "mfaSecret" TEXT,
    "mfaMethod" TEXT,
    "backupCodes" TEXT[],
    "ssoProvider" TEXT,
    "ssoSubject" TEXT,
    "userId" TEXT NOT NULL,
    "tenantId" TEXT,
    "portal" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastLoginAt" TIMESTAMP(3),
    "failedLoginAttempts" INTEGER NOT NULL DEFAULT 0,
    "lockedUntil" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "auth_identities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cross_portal_sessions" (
    "id" TEXT NOT NULL,
    "sessionToken" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "tenantId" TEXT,
    "tenantType" TEXT,
    "deploymentModel" TEXT,
    "databaseUrl" TEXT,
    "targetPortal" TEXT NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "deviceFingerprint" TEXT,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cross_portal_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_campaign_steps" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "stepOrder" INTEGER NOT NULL,
    "delayMinutes" INTEGER NOT NULL DEFAULT 0,
    "type" TEXT NOT NULL DEFAULT 'email',
    "subject" TEXT,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platform_campaign_steps_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_campaign_enrollments" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "tenantId" TEXT,
    "leadId" TEXT,
    "currentStep" INTEGER NOT NULL DEFAULT 1,
    "nextStepDueAt" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platform_campaign_enrollments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "auth_identities_email_key" ON "auth_identities"("email");

-- CreateIndex
CREATE INDEX "auth_identities_email_idx" ON "auth_identities"("email");

-- CreateIndex
CREATE INDEX "auth_identities_tenantId_idx" ON "auth_identities"("tenantId");

-- CreateIndex
CREATE INDEX "auth_identities_phone_idx" ON "auth_identities"("phone");

-- CreateIndex
CREATE UNIQUE INDEX "cross_portal_sessions_sessionToken_key" ON "cross_portal_sessions"("sessionToken");

-- CreateIndex
CREATE INDEX "cross_portal_sessions_sessionToken_idx" ON "cross_portal_sessions"("sessionToken");

-- CreateIndex
CREATE INDEX "cross_portal_sessions_userId_idx" ON "cross_portal_sessions"("userId");

-- CreateIndex
CREATE INDEX "cross_portal_sessions_tenantId_idx" ON "cross_portal_sessions"("tenantId");

-- CreateIndex
CREATE INDEX "cross_portal_sessions_targetPortal_idx" ON "cross_portal_sessions"("targetPortal");

-- CreateIndex
CREATE INDEX "cross_portal_sessions_expiresAt_idx" ON "cross_portal_sessions"("expiresAt");

-- CreateIndex
CREATE UNIQUE INDEX "platform_campaign_steps_campaignId_stepOrder_key" ON "platform_campaign_steps"("campaignId", "stepOrder");

-- CreateIndex
CREATE INDEX "platform_campaign_enrollments_campaignId_idx" ON "platform_campaign_enrollments"("campaignId");

-- CreateIndex
CREATE INDEX "platform_campaign_enrollments_tenantId_idx" ON "platform_campaign_enrollments"("tenantId");

-- CreateIndex
CREATE INDEX "platform_campaign_enrollments_status_idx" ON "platform_campaign_enrollments"("status");

-- CreateIndex
CREATE INDEX "platform_campaign_enrollments_nextStepDueAt_idx" ON "platform_campaign_enrollments"("nextStepDueAt");

-- CreateIndex
CREATE INDEX "platform_campaigns_isActive_idx" ON "platform_campaigns"("isActive");

-- CreateIndex
CREATE INDEX "platform_campaigns_triggerType_idx" ON "platform_campaigns"("triggerType");

-- AddForeignKey
ALTER TABLE "platform_campaign_steps" ADD CONSTRAINT "platform_campaign_steps_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "platform_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_campaign_enrollments" ADD CONSTRAINT "platform_campaign_enrollments_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "platform_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;
