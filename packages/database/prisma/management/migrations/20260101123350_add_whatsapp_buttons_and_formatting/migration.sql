/*
  Warnings:

  - You are about to drop the column `tenantId` on the `lead_import_batches` table. All the data in the column will be lost.
  - You are about to drop the column `tenantId` on the `security_events` table. All the data in the column will be lost.
  - You are about to drop the `appointment_slots` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `appointments` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `campaign_messages` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `campaigns` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `commission_ledger` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `consultation_services` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `consultations` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `discount_applications` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `discounts` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `equipment` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `holidays` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `imaging_order_items` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `imaging_orders` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `imaging_services` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `lab_order_items` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `lab_orders` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `lab_result_items` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `lab_results` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `lab_tests` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `lead_activities` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `leads` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `message_queue` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `patients` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `payments` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `prescriptions` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `quality_control` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `referring_providers` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `sample_tracking` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `scheduled_reminders` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `slot_availability` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `slot_templates` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `test_package_items` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `test_packages` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `test_parameter_reference_ranges` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `test_parameters` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `user_schedules` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `user_session_activities` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `user_sessions` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `users` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `whatsapp_conversations` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `whatsapp_messages` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `whatsapp_templates` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "appointment_slots" DROP CONSTRAINT "appointment_slots_templateId_fkey";

-- DropForeignKey
ALTER TABLE "appointment_slots" DROP CONSTRAINT "appointment_slots_userId_fkey";

-- DropForeignKey
ALTER TABLE "appointments" DROP CONSTRAINT "appointments_patientId_fkey";

-- DropForeignKey
ALTER TABLE "appointments" DROP CONSTRAINT "appointments_slotId_fkey";

-- DropForeignKey
ALTER TABLE "campaign_messages" DROP CONSTRAINT "campaign_messages_campaignId_fkey";

-- DropForeignKey
ALTER TABLE "commission_ledger" DROP CONSTRAINT "commission_ledger_providerId_fkey";

-- DropForeignKey
ALTER TABLE "consultations" DROP CONSTRAINT "consultations_patientId_fkey";

-- DropForeignKey
ALTER TABLE "consultations" DROP CONSTRAINT "consultations_serviceId_fkey";

-- DropForeignKey
ALTER TABLE "discount_applications" DROP CONSTRAINT "discount_applications_discountId_fkey";

-- DropForeignKey
ALTER TABLE "discount_applications" DROP CONSTRAINT "discount_applications_orderId_fkey";

-- DropForeignKey
ALTER TABLE "imaging_order_items" DROP CONSTRAINT "imaging_order_items_imagingOrderId_fkey";

-- DropForeignKey
ALTER TABLE "imaging_order_items" DROP CONSTRAINT "imaging_order_items_serviceId_fkey";

-- DropForeignKey
ALTER TABLE "imaging_orders" DROP CONSTRAINT "imaging_orders_patientId_fkey";

-- DropForeignKey
ALTER TABLE "imaging_orders" DROP CONSTRAINT "imaging_orders_referringProviderId_fkey";

-- DropForeignKey
ALTER TABLE "imaging_orders" DROP CONSTRAINT "imaging_orders_serviceId_fkey";

-- DropForeignKey
ALTER TABLE "imaging_services" DROP CONSTRAINT "imaging_services_equipmentId_fkey";

-- DropForeignKey
ALTER TABLE "lab_order_items" DROP CONSTRAINT "lab_order_items_orderId_fkey";

-- DropForeignKey
ALTER TABLE "lab_order_items" DROP CONSTRAINT "lab_order_items_packageId_fkey";

-- DropForeignKey
ALTER TABLE "lab_order_items" DROP CONSTRAINT "lab_order_items_testId_fkey";

-- DropForeignKey
ALTER TABLE "lab_orders" DROP CONSTRAINT "lab_orders_packageId_fkey";

-- DropForeignKey
ALTER TABLE "lab_orders" DROP CONSTRAINT "lab_orders_patientId_fkey";

-- DropForeignKey
ALTER TABLE "lab_orders" DROP CONSTRAINT "lab_orders_referringProviderId_fkey";

-- DropForeignKey
ALTER TABLE "lab_result_items" DROP CONSTRAINT "lab_result_items_resultId_fkey";

-- DropForeignKey
ALTER TABLE "lab_results" DROP CONSTRAINT "lab_results_orderId_fkey";

-- DropForeignKey
ALTER TABLE "lab_results" DROP CONSTRAINT "lab_results_patientId_fkey";

-- DropForeignKey
ALTER TABLE "lab_tests" DROP CONSTRAINT "lab_tests_equipmentId_fkey";

-- DropForeignKey
ALTER TABLE "lead_activities" DROP CONSTRAINT "lead_activities_leadId_fkey";

-- DropForeignKey
ALTER TABLE "prescriptions" DROP CONSTRAINT "prescriptions_consultationId_fkey";

-- DropForeignKey
ALTER TABLE "quality_control" DROP CONSTRAINT "quality_control_testId_fkey";

-- DropForeignKey
ALTER TABLE "sample_tracking" DROP CONSTRAINT "sample_tracking_orderId_fkey";

-- DropForeignKey
ALTER TABLE "slot_availability" DROP CONSTRAINT "slot_availability_machineId_fkey";

-- DropForeignKey
ALTER TABLE "test_package_items" DROP CONSTRAINT "test_package_items_packageId_fkey";

-- DropForeignKey
ALTER TABLE "test_package_items" DROP CONSTRAINT "test_package_items_testId_fkey";

-- DropForeignKey
ALTER TABLE "test_parameter_reference_ranges" DROP CONSTRAINT "test_parameter_reference_ranges_parameterId_fkey";

-- DropForeignKey
ALTER TABLE "test_parameters" DROP CONSTRAINT "test_parameters_testId_fkey";

-- DropForeignKey
ALTER TABLE "user_schedules" DROP CONSTRAINT "user_schedules_userId_fkey";

-- DropForeignKey
ALTER TABLE "user_session_activities" DROP CONSTRAINT "user_session_activities_sessionId_fkey";

-- DropForeignKey
ALTER TABLE "user_sessions" DROP CONSTRAINT "user_sessions_userId_fkey";

-- DropForeignKey
ALTER TABLE "whatsapp_messages" DROP CONSTRAINT "whatsapp_messages_conversationId_fkey";

-- DropIndex
DROP INDEX "lead_import_batches_tenantId_idx";

-- DropIndex
DROP INDEX "security_events_tenantId_idx";

-- AlterTable
ALTER TABLE "lead_import_batches" DROP COLUMN "tenantId";

-- AlterTable
ALTER TABLE "security_events" DROP COLUMN "tenantId";

-- AlterTable
ALTER TABLE "tenant_config" ADD COLUMN     "appointmentDuration" INTEGER NOT NULL DEFAULT 30,
ADD COLUMN     "moduleOverrides" JSONB,
ALTER COLUMN "currency" SET DEFAULT 'USD',
ALTER COLUMN "dateFormat" SET DEFAULT 'MM/DD/YYYY';

-- DropTable
DROP TABLE "appointment_slots";

-- DropTable
DROP TABLE "appointments";

-- DropTable
DROP TABLE "campaign_messages";

-- DropTable
DROP TABLE "campaigns";

-- DropTable
DROP TABLE "commission_ledger";

-- DropTable
DROP TABLE "consultation_services";

-- DropTable
DROP TABLE "consultations";

-- DropTable
DROP TABLE "discount_applications";

-- DropTable
DROP TABLE "discounts";

-- DropTable
DROP TABLE "equipment";

-- DropTable
DROP TABLE "holidays";

-- DropTable
DROP TABLE "imaging_order_items";

-- DropTable
DROP TABLE "imaging_orders";

-- DropTable
DROP TABLE "imaging_services";

-- DropTable
DROP TABLE "lab_order_items";

-- DropTable
DROP TABLE "lab_orders";

-- DropTable
DROP TABLE "lab_result_items";

-- DropTable
DROP TABLE "lab_results";

-- DropTable
DROP TABLE "lab_tests";

-- DropTable
DROP TABLE "lead_activities";

-- DropTable
DROP TABLE "leads";

-- DropTable
DROP TABLE "message_queue";

-- DropTable
DROP TABLE "patients";

-- DropTable
DROP TABLE "payments";

-- DropTable
DROP TABLE "prescriptions";

-- DropTable
DROP TABLE "quality_control";

-- DropTable
DROP TABLE "referring_providers";

-- DropTable
DROP TABLE "sample_tracking";

-- DropTable
DROP TABLE "scheduled_reminders";

-- DropTable
DROP TABLE "slot_availability";

-- DropTable
DROP TABLE "slot_templates";

-- DropTable
DROP TABLE "test_package_items";

-- DropTable
DROP TABLE "test_packages";

-- DropTable
DROP TABLE "test_parameter_reference_ranges";

-- DropTable
DROP TABLE "test_parameters";

-- DropTable
DROP TABLE "user_schedules";

-- DropTable
DROP TABLE "user_session_activities";

-- DropTable
DROP TABLE "user_sessions";

-- DropTable
DROP TABLE "users";

-- DropTable
DROP TABLE "whatsapp_conversations";

-- DropTable
DROP TABLE "whatsapp_messages";

-- DropTable
DROP TABLE "whatsapp_templates";

-- DropEnum
DROP TYPE "DiscountType";

-- DropEnum
DROP TYPE "EquipmentStatus";

-- DropEnum
DROP TYPE "PaymentMethod";

-- DropEnum
DROP TYPE "PaymentStatus";

-- CreateTable
CREATE TABLE "organization_types" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "defaultModules" JSONB NOT NULL,
    "defaultSettings" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organization_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "timezones" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "utcOffset" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "timezones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "countries" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phoneCode" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "countries_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "states" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "countryCode" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "states_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "super_admins" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'super_admin',
    "phone" TEXT,
    "avatar" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastLoginAt" TIMESTAMP(3),
    "passwordChangedAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "super_admins_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "super_admin_sessions" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sessionToken" TEXT NOT NULL,
    "refreshToken" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "deviceFingerprint" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isRevoked" BOOLEAN NOT NULL DEFAULT false,
    "revokedAt" TIMESTAMP(3),
    "revokedBy" TEXT,
    "revokedReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "super_admin_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "super_admin_session_activities" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "endpoint" TEXT,
    "method" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "statusCode" INTEGER,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "super_admin_session_activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenants" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "primaryContactName" TEXT,
    "primaryContactEmail" TEXT,
    "primaryContactPhone" TEXT,
    "primaryContactTitle" TEXT,
    "adminContactName" TEXT,
    "adminContactEmail" TEXT,
    "adminContactPhone" TEXT,
    "adminContactTitle" TEXT,
    "billingContactName" TEXT,
    "billingContactEmail" TEXT,
    "billingContactPhone" TEXT,
    "billingContactTitle" TEXT,
    "street" TEXT,
    "city" TEXT,
    "state" TEXT,
    "zipCode" TEXT,
    "country" TEXT DEFAULT 'USA',
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "workingHoursStart" TEXT NOT NULL DEFAULT '09:00',
    "workingHoursEnd" TEXT NOT NULL DEFAULT '17:00',
    "appointmentDuration" INTEGER NOT NULL DEFAULT 30,
    "maxUsers" INTEGER NOT NULL DEFAULT 10,
    "currentUserCount" INTEGER NOT NULL DEFAULT 0,
    "storageQuotaMB" DOUBLE PRECISION NOT NULL DEFAULT 1000,
    "apiRateLimit" INTEGER NOT NULL DEFAULT 1000,
    "trialEndsAt" TIMESTAMP(3),
    "parentTenantId" TEXT,
    "deploymentModel" TEXT NOT NULL DEFAULT 'shared',
    "dedicatedDatabaseUrl" TEXT,
    "tenantPortalUrl" TEXT,
    "patientPortalUrl" TEXT,
    "tenantApiUrl" TEXT,
    "tenantApiKey" TEXT,
    "orgCode" TEXT,
    "subdomain" TEXT,
    "subdomainStatus" TEXT DEFAULT 'active',
    "subdomainReservedAt" TIMESTAMP(3),
    "databaseHost" TEXT,
    "databasePort" INTEGER,
    "databaseName" TEXT,
    "databaseUsername" TEXT,
    "databasePassword" TEXT,
    "databaseSSL" BOOLEAN NOT NULL DEFAULT true,
    "tenantApiKeyHash" TEXT,
    "tenantApiKeyLabel" TEXT,
    "tenantApiKeyCreatedAt" TIMESTAMP(3),
    "tenantApiKeyLastUsedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tenants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscription_plans" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "planType" TEXT NOT NULL,
    "price" DOUBLE PRECISION DEFAULT 0,
    "currency" TEXT DEFAULT 'USD',
    "billingCycle" TEXT NOT NULL,
    "organizationTypeId" TEXT,
    "includedModules" JSONB,
    "featureFlags" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "subscription_plans_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubscriptionPlanPricing" (
    "id" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "countryCode" TEXT,
    "currency" TEXT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SubscriptionPlanPricing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscriptions" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "planId" TEXT,
    "planName" TEXT NOT NULL,
    "planType" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "billingCycle" TEXT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3),
    "renewalDate" TIMESTAMP(3),
    "autoRenew" BOOLEAN NOT NULL DEFAULT true,
    "paymentMethod" TEXT,
    "lastPaymentDate" TIMESTAMP(3),
    "nextPaymentDate" TIMESTAMP(3),
    "cancellationDate" TIMESTAMP(3),
    "cancellationReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "license_types" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL,
    "hasQuantity" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "license_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscription_plan_licenses" (
    "id" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "licenseTypeId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "subscription_plan_licenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "subscription_licenses" (
    "id" TEXT NOT NULL,
    "subscriptionId" TEXT NOT NULL,
    "licenseTypeId" TEXT NOT NULL,
    "quantity" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "activatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "subscription_licenses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "license_usage_logs" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "licenseTypeId" TEXT NOT NULL,
    "usageCount" INTEGER NOT NULL DEFAULT 1,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,

    CONSTRAINT "license_usage_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_templates" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "configSchema" JSONB NOT NULL,
    "isPopular" BOOLEAN NOT NULL DEFAULT false,
    "documentation" TEXT,
    "isDeprecated" BOOLEAN NOT NULL DEFAULT false,
    "deprecatedAt" TIMESTAMP(3),
    "deprecationReason" TEXT,
    "recommendedAlternative" TEXT,
    "endOfLifeDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdBy" TEXT NOT NULL,

    CONSTRAINT "integration_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "integration_assignments" (
    "id" TEXT NOT NULL,
    "templateId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "isShared" BOOLEAN NOT NULL DEFAULT false,
    "requestsPerDay" INTEGER,
    "requestsPerMonth" INTEGER,
    "rateLimit" INTEGER,
    "enforcementPolicy" TEXT,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "assignedBy" TEXT NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "revokedBy" TEXT,
    "revocationReason" TEXT,

    CONSTRAINT "integration_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "specialties" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "code" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "specialties_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_specialties" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "specialtyId" TEXT NOT NULL,
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tenant_specialties_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "adminType" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "beforeState" JSONB,
    "afterState" JSONB,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "severity" TEXT NOT NULL DEFAULT 'info',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_metrics" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "activeUsers" INTEGER NOT NULL DEFAULT 0,
    "totalUsers" INTEGER NOT NULL DEFAULT 0,
    "storageUsedMB" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "apiCallsToday" INTEGER NOT NULL DEFAULT 0,
    "lastActivityAt" TIMESTAMP(3),
    "lastSyncAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tenant_metrics_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_activity_logs" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT,
    "userName" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "entityName" TEXT,
    "details" JSONB,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tenant_activity_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "database_instances" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "host" TEXT NOT NULL,
    "port" INTEGER NOT NULL,
    "database" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "version" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "database_instances_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "database_backup_schedules" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "frequency" TEXT NOT NULL,
    "time" TEXT NOT NULL,
    "dayOfWeek" INTEGER,
    "dayOfMonth" INTEGER,
    "incrementalEnabled" BOOLEAN NOT NULL DEFAULT false,
    "incrementalFrequency" TEXT,
    "location" TEXT NOT NULL,
    "retentionDays" INTEGER NOT NULL DEFAULT 30,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastBackupAt" TIMESTAMP(3),
    "nextBackupAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "database_backup_schedules_pkey" PRIMARY KEY ("id")
);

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

-- CreateTable
CREATE TABLE "tenant_admin_temporary_passwords" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "userEmail" TEXT NOT NULL,
    "encryptedPassword" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "isUsed" BOOLEAN NOT NULL DEFAULT false,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdBy" TEXT NOT NULL,

    CONSTRAINT "tenant_admin_temporary_passwords_pkey" PRIMARY KEY ("id")
);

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

-- CreateTable
CREATE TABLE "messaging_provider_configs" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "channels" TEXT[],
    "preferredChannel" TEXT NOT NULL DEFAULT 'WHATSAPP',
    "providers" JSONB NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "messaging_provider_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "billing_profiles" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "legalName" TEXT NOT NULL,
    "taxId" TEXT,
    "addressLine1" TEXT,
    "addressLine2" TEXT,
    "city" TEXT,
    "state" TEXT,
    "postalCode" TEXT,
    "country" TEXT NOT NULL DEFAULT 'US',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "billing_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_invoices" (
    "id" TEXT NOT NULL,
    "invoiceNumber" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "billingPeriod" TEXT,
    "dateIssued" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "subtotal" DOUBLE PRECISION NOT NULL,
    "taxTotal" DOUBLE PRECISION NOT NULL,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "taxBreakdown" JSONB,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "pdfUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platform_invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_invoice_items" (
    "id" TEXT NOT NULL,
    "invoiceId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPrice" DOUBLE PRECISION NOT NULL,
    "totalPrice" DOUBLE PRECISION NOT NULL,
    "taxRate" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "platform_invoice_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_settings" (
    "id" TEXT NOT NULL,
    "companyName" TEXT NOT NULL,
    "taxId" TEXT,
    "addressLine1" TEXT,
    "city" TEXT,
    "state" TEXT,
    "postalCode" TEXT,
    "country" TEXT NOT NULL DEFAULT 'US',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platform_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_banking_details" (
    "id" TEXT NOT NULL,
    "countryCode" TEXT NOT NULL,
    "bankName" TEXT NOT NULL,
    "accountNumber" TEXT NOT NULL,
    "routingCode" TEXT NOT NULL,
    "swiftCode" TEXT,
    "beneficiaryName" TEXT NOT NULL,
    "platformSettingsId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platform_banking_details_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_campaigns" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "type" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "targetAudience" JSONB NOT NULL,
    "channels" TEXT[],
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3),
    "emailSubject" TEXT,
    "emailContent" TEXT,
    "inAppMessage" TEXT,
    "ctaText" TEXT,
    "ctaUrl" TEXT,
    "sentCount" INTEGER NOT NULL DEFAULT 0,
    "openedCount" INTEGER NOT NULL DEFAULT 0,
    "clickedCount" INTEGER NOT NULL DEFAULT 0,
    "convertedCount" INTEGER NOT NULL DEFAULT 0,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platform_campaigns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_campaign_messages" (
    "id" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "recipientEmail" TEXT NOT NULL,
    "recipientName" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "subject" TEXT,
    "content" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "sentAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "openedAt" TIMESTAMP(3),
    "clickedAt" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "platform_campaign_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_leads" (
    "id" TEXT NOT NULL,
    "organizationName" TEXT NOT NULL,
    "contactName" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "city" TEXT,
    "state" TEXT,
    "country" TEXT NOT NULL DEFAULT 'IN',
    "source" TEXT NOT NULL,
    "sourceDetails" JSONB,
    "status" TEXT NOT NULL,
    "score" INTEGER NOT NULL DEFAULT 0,
    "interestedPlan" TEXT,
    "estimatedBudget" TEXT,
    "timeline" TEXT,
    "assignedTo" TEXT,
    "assignedAt" TIMESTAMP(3),
    "convertedToTenant" BOOLEAN NOT NULL DEFAULT false,
    "tenantId" TEXT,
    "convertedAt" TIMESTAMP(3),
    "lastContactedAt" TIMESTAMP(3),
    "nextFollowUpAt" TIMESTAMP(3),
    "notes" TEXT,
    "importBatchId" TEXT,
    "importedAt" TIMESTAMP(3),
    "importedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platform_leads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_lead_activities" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "outcome" TEXT,
    "notes" TEXT,
    "performedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "platform_lead_activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "global_whatsapp_templates" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'en',
    "defaultHeader" TEXT,
    "defaultBody" TEXT NOT NULL,
    "defaultFooter" TEXT,
    "defaultButtons" JSONB,
    "buttonType" TEXT,
    "buttons" JSONB,
    "useRichFormatting" BOOLEAN NOT NULL DEFAULT true,
    "variables" TEXT[],
    "description" TEXT,
    "isRecommended" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "global_whatsapp_templates_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "organization_types_code_key" ON "organization_types"("code");

-- CreateIndex
CREATE UNIQUE INDEX "timezones_identifier_key" ON "timezones"("identifier");

-- CreateIndex
CREATE UNIQUE INDEX "countries_code_key" ON "countries"("code");

-- CreateIndex
CREATE INDEX "states_countryCode_idx" ON "states"("countryCode");

-- CreateIndex
CREATE UNIQUE INDEX "states_countryCode_code_key" ON "states"("countryCode", "code");

-- CreateIndex
CREATE UNIQUE INDEX "super_admins_email_key" ON "super_admins"("email");

-- CreateIndex
CREATE INDEX "super_admins_email_idx" ON "super_admins"("email");

-- CreateIndex
CREATE INDEX "super_admins_isActive_idx" ON "super_admins"("isActive");

-- CreateIndex
CREATE INDEX "super_admins_createdBy_idx" ON "super_admins"("createdBy");

-- CreateIndex
CREATE UNIQUE INDEX "super_admin_sessions_sessionToken_key" ON "super_admin_sessions"("sessionToken");

-- CreateIndex
CREATE UNIQUE INDEX "super_admin_sessions_refreshToken_key" ON "super_admin_sessions"("refreshToken");

-- CreateIndex
CREATE INDEX "super_admin_sessions_userId_idx" ON "super_admin_sessions"("userId");

-- CreateIndex
CREATE INDEX "super_admin_sessions_sessionToken_idx" ON "super_admin_sessions"("sessionToken");

-- CreateIndex
CREATE INDEX "super_admin_sessions_isActive_expiresAt_idx" ON "super_admin_sessions"("isActive", "expiresAt");

-- CreateIndex
CREATE INDEX "super_admin_session_activities_sessionId_idx" ON "super_admin_session_activities"("sessionId");

-- CreateIndex
CREATE INDEX "super_admin_session_activities_timestamp_idx" ON "super_admin_session_activities"("timestamp");

-- CreateIndex
CREATE UNIQUE INDEX "tenants_email_key" ON "tenants"("email");

-- CreateIndex
CREATE UNIQUE INDEX "tenants_orgCode_key" ON "tenants"("orgCode");

-- CreateIndex
CREATE UNIQUE INDEX "tenants_subdomain_key" ON "tenants"("subdomain");

-- CreateIndex
CREATE INDEX "tenants_status_idx" ON "tenants"("status");

-- CreateIndex
CREATE INDEX "tenants_parentTenantId_idx" ON "tenants"("parentTenantId");

-- CreateIndex
CREATE INDEX "tenants_deploymentModel_idx" ON "tenants"("deploymentModel");

-- CreateIndex
CREATE INDEX "tenants_subdomain_idx" ON "tenants"("subdomain");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_plans_name_key" ON "subscription_plans"("name");

-- CreateIndex
CREATE INDEX "subscription_plans_organizationTypeId_idx" ON "subscription_plans"("organizationTypeId");

-- CreateIndex
CREATE INDEX "subscription_plans_planType_idx" ON "subscription_plans"("planType");

-- CreateIndex
CREATE UNIQUE INDEX "SubscriptionPlanPricing_planId_countryCode_currency_key" ON "SubscriptionPlanPricing"("planId", "countryCode", "currency");

-- CreateIndex
CREATE INDEX "subscriptions_tenantId_idx" ON "subscriptions"("tenantId");

-- CreateIndex
CREATE INDEX "subscriptions_planId_idx" ON "subscriptions"("planId");

-- CreateIndex
CREATE INDEX "subscriptions_status_idx" ON "subscriptions"("status");

-- CreateIndex
CREATE INDEX "subscriptions_endDate_idx" ON "subscriptions"("endDate");

-- CreateIndex
CREATE UNIQUE INDEX "license_types_key_key" ON "license_types"("key");

-- CreateIndex
CREATE INDEX "license_types_key_idx" ON "license_types"("key");

-- CreateIndex
CREATE INDEX "license_types_category_idx" ON "license_types"("category");

-- CreateIndex
CREATE INDEX "license_types_isActive_idx" ON "license_types"("isActive");

-- CreateIndex
CREATE INDEX "subscription_plan_licenses_planId_idx" ON "subscription_plan_licenses"("planId");

-- CreateIndex
CREATE INDEX "subscription_plan_licenses_licenseTypeId_idx" ON "subscription_plan_licenses"("licenseTypeId");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_plan_licenses_planId_licenseTypeId_key" ON "subscription_plan_licenses"("planId", "licenseTypeId");

-- CreateIndex
CREATE INDEX "subscription_licenses_subscriptionId_idx" ON "subscription_licenses"("subscriptionId");

-- CreateIndex
CREATE INDEX "subscription_licenses_licenseTypeId_idx" ON "subscription_licenses"("licenseTypeId");

-- CreateIndex
CREATE INDEX "subscription_licenses_isActive_idx" ON "subscription_licenses"("isActive");

-- CreateIndex
CREATE UNIQUE INDEX "subscription_licenses_subscriptionId_licenseTypeId_key" ON "subscription_licenses"("subscriptionId", "licenseTypeId");

-- CreateIndex
CREATE INDEX "license_usage_logs_tenantId_licenseTypeId_idx" ON "license_usage_logs"("tenantId", "licenseTypeId");

-- CreateIndex
CREATE INDEX "license_usage_logs_timestamp_idx" ON "license_usage_logs"("timestamp");

-- CreateIndex
CREATE INDEX "integration_templates_category_idx" ON "integration_templates"("category");

-- CreateIndex
CREATE INDEX "integration_templates_isDeprecated_idx" ON "integration_templates"("isDeprecated");

-- CreateIndex
CREATE UNIQUE INDEX "integration_templates_provider_name_key" ON "integration_templates"("provider", "name");

-- CreateIndex
CREATE INDEX "integration_assignments_tenantId_idx" ON "integration_assignments"("tenantId");

-- CreateIndex
CREATE INDEX "integration_assignments_templateId_idx" ON "integration_assignments"("templateId");

-- CreateIndex
CREATE INDEX "integration_assignments_isShared_idx" ON "integration_assignments"("isShared");

-- CreateIndex
CREATE UNIQUE INDEX "integration_assignments_templateId_tenantId_key" ON "integration_assignments"("templateId", "tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "specialties_name_key" ON "specialties"("name");

-- CreateIndex
CREATE INDEX "specialties_isActive_idx" ON "specialties"("isActive");

-- CreateIndex
CREATE INDEX "tenant_specialties_tenantId_idx" ON "tenant_specialties"("tenantId");

-- CreateIndex
CREATE INDEX "tenant_specialties_specialtyId_idx" ON "tenant_specialties"("specialtyId");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_specialties_tenantId_specialtyId_key" ON "tenant_specialties"("tenantId", "specialtyId");

-- CreateIndex
CREATE INDEX "audit_logs_adminId_idx" ON "audit_logs"("adminId");

-- CreateIndex
CREATE INDEX "audit_logs_entityType_entityId_idx" ON "audit_logs"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "audit_logs_createdAt_idx" ON "audit_logs"("createdAt");

-- CreateIndex
CREATE INDEX "audit_logs_severity_idx" ON "audit_logs"("severity");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_metrics_tenantId_key" ON "tenant_metrics"("tenantId");

-- CreateIndex
CREATE INDEX "tenant_metrics_tenantId_idx" ON "tenant_metrics"("tenantId");

-- CreateIndex
CREATE INDEX "tenant_activity_logs_tenantId_createdAt_idx" ON "tenant_activity_logs"("tenantId", "createdAt");

-- CreateIndex
CREATE INDEX "tenant_activity_logs_action_idx" ON "tenant_activity_logs"("action");

-- CreateIndex
CREATE UNIQUE INDEX "database_instances_tenantId_key" ON "database_instances"("tenantId");

-- CreateIndex
CREATE INDEX "database_instances_tenantId_idx" ON "database_instances"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "database_backup_schedules_tenantId_key" ON "database_backup_schedules"("tenantId");

-- CreateIndex
CREATE INDEX "database_backup_schedules_tenantId_idx" ON "database_backup_schedules"("tenantId");

-- CreateIndex
CREATE INDEX "database_backup_schedules_nextBackupAt_idx" ON "database_backup_schedules"("nextBackupAt");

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

-- CreateIndex
CREATE INDEX "tenant_admin_temporary_passwords_tenantId_idx" ON "tenant_admin_temporary_passwords"("tenantId");

-- CreateIndex
CREATE INDEX "tenant_admin_temporary_passwords_userId_idx" ON "tenant_admin_temporary_passwords"("userId");

-- CreateIndex
CREATE INDEX "tenant_admin_temporary_passwords_expiresAt_idx" ON "tenant_admin_temporary_passwords"("expiresAt");

-- CreateIndex
CREATE INDEX "tenant_admin_temporary_passwords_isUsed_idx" ON "tenant_admin_temporary_passwords"("isUsed");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_admin_temporary_passwords_tenantId_userId_key" ON "tenant_admin_temporary_passwords"("tenantId", "userId");

-- CreateIndex
CREATE INDEX "email_provider_configs_provider_idx" ON "email_provider_configs"("provider");

-- CreateIndex
CREATE INDEX "email_provider_configs_is_active_idx" ON "email_provider_configs"("is_active");

-- CreateIndex
CREATE INDEX "email_provider_configs_created_by_idx" ON "email_provider_configs"("created_by");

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

-- CreateIndex
CREATE UNIQUE INDEX "messaging_provider_configs_tenantId_key" ON "messaging_provider_configs"("tenantId");

-- CreateIndex
CREATE INDEX "messaging_provider_configs_tenantId_idx" ON "messaging_provider_configs"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "billing_profiles_tenantId_key" ON "billing_profiles"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "platform_invoices_invoiceNumber_key" ON "platform_invoices"("invoiceNumber");

-- CreateIndex
CREATE INDEX "platform_invoices_tenantId_idx" ON "platform_invoices"("tenantId");

-- CreateIndex
CREATE INDEX "platform_invoices_status_idx" ON "platform_invoices"("status");

-- CreateIndex
CREATE INDEX "platform_invoices_dateIssued_idx" ON "platform_invoices"("dateIssued");

-- CreateIndex
CREATE INDEX "platform_invoice_items_invoiceId_idx" ON "platform_invoice_items"("invoiceId");

-- CreateIndex
CREATE UNIQUE INDEX "platform_banking_details_platformSettingsId_countryCode_key" ON "platform_banking_details"("platformSettingsId", "countryCode");

-- CreateIndex
CREATE INDEX "platform_campaigns_status_idx" ON "platform_campaigns"("status");

-- CreateIndex
CREATE INDEX "platform_campaigns_type_idx" ON "platform_campaigns"("type");

-- CreateIndex
CREATE INDEX "platform_campaigns_createdBy_idx" ON "platform_campaigns"("createdBy");

-- CreateIndex
CREATE INDEX "platform_campaign_messages_campaignId_idx" ON "platform_campaign_messages"("campaignId");

-- CreateIndex
CREATE INDEX "platform_campaign_messages_tenantId_idx" ON "platform_campaign_messages"("tenantId");

-- CreateIndex
CREATE INDEX "platform_campaign_messages_status_idx" ON "platform_campaign_messages"("status");

-- CreateIndex
CREATE UNIQUE INDEX "platform_leads_tenantId_key" ON "platform_leads"("tenantId");

-- CreateIndex
CREATE INDEX "platform_leads_status_idx" ON "platform_leads"("status");

-- CreateIndex
CREATE INDEX "platform_leads_source_idx" ON "platform_leads"("source");

-- CreateIndex
CREATE INDEX "platform_leads_score_idx" ON "platform_leads"("score");

-- CreateIndex
CREATE INDEX "platform_leads_assignedTo_idx" ON "platform_leads"("assignedTo");

-- CreateIndex
CREATE INDEX "platform_leads_importBatchId_idx" ON "platform_leads"("importBatchId");

-- CreateIndex
CREATE INDEX "platform_lead_activities_leadId_idx" ON "platform_lead_activities"("leadId");

-- CreateIndex
CREATE INDEX "platform_lead_activities_performedBy_idx" ON "platform_lead_activities"("performedBy");

-- CreateIndex
CREATE INDEX "global_whatsapp_templates_category_idx" ON "global_whatsapp_templates"("category");

-- CreateIndex
CREATE INDEX "global_whatsapp_templates_isRecommended_idx" ON "global_whatsapp_templates"("isRecommended");

-- AddForeignKey
ALTER TABLE "states" ADD CONSTRAINT "states_countryCode_fkey" FOREIGN KEY ("countryCode") REFERENCES "countries"("code") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "super_admins" ADD CONSTRAINT "super_admins_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "super_admins"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "super_admin_sessions" ADD CONSTRAINT "super_admin_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "super_admins"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "super_admin_session_activities" ADD CONSTRAINT "super_admin_session_activities_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "super_admin_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenants" ADD CONSTRAINT "tenants_parentTenantId_fkey" FOREIGN KEY ("parentTenantId") REFERENCES "tenants"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_plans" ADD CONSTRAINT "subscription_plans_organizationTypeId_fkey" FOREIGN KEY ("organizationTypeId") REFERENCES "organization_types"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubscriptionPlanPricing" ADD CONSTRAINT "SubscriptionPlanPricing_planId_fkey" FOREIGN KEY ("planId") REFERENCES "subscription_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_planId_fkey" FOREIGN KEY ("planId") REFERENCES "subscription_plans"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_plan_licenses" ADD CONSTRAINT "subscription_plan_licenses_planId_fkey" FOREIGN KEY ("planId") REFERENCES "subscription_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_plan_licenses" ADD CONSTRAINT "subscription_plan_licenses_licenseTypeId_fkey" FOREIGN KEY ("licenseTypeId") REFERENCES "license_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_licenses" ADD CONSTRAINT "subscription_licenses_licenseTypeId_fkey" FOREIGN KEY ("licenseTypeId") REFERENCES "license_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "subscription_licenses" ADD CONSTRAINT "subscription_licenses_subscriptionId_fkey" FOREIGN KEY ("subscriptionId") REFERENCES "subscriptions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "license_usage_logs" ADD CONSTRAINT "license_usage_logs_licenseTypeId_fkey" FOREIGN KEY ("licenseTypeId") REFERENCES "license_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_assignments" ADD CONSTRAINT "integration_assignments_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "integration_templates"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "integration_assignments" ADD CONSTRAINT "integration_assignments_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_specialties" ADD CONSTRAINT "tenant_specialties_specialtyId_fkey" FOREIGN KEY ("specialtyId") REFERENCES "specialties"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_specialties" ADD CONSTRAINT "tenant_specialties_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "super_admins"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_metrics" ADD CONSTRAINT "tenant_metrics_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_activity_logs" ADD CONSTRAINT "tenant_activity_logs_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "database_instances" ADD CONSTRAINT "database_instances_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "database_backup_schedules" ADD CONSTRAINT "database_backup_schedules_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "super_admin_api_keys" ADD CONSTRAINT "super_admin_api_keys_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "super_admins"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_key_usage_logs" ADD CONSTRAINT "api_key_usage_logs_apiKeyId_fkey" FOREIGN KEY ("apiKeyId") REFERENCES "super_admin_api_keys"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "database_config_history" ADD CONSTRAINT "database_config_history_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "database_config_history" ADD CONSTRAINT "database_config_history_changedBy_fkey" FOREIGN KEY ("changedBy") REFERENCES "super_admins"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_admin_temporary_passwords" ADD CONSTRAINT "tenant_admin_temporary_passwords_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_admin_temporary_passwords" ADD CONSTRAINT "tenant_admin_temporary_passwords_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "super_admins"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "email_provider_configs" ADD CONSTRAINT "email_provider_configs_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "super_admins"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_integrations" ADD CONSTRAINT "platform_integrations_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "super_admins"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messaging_provider_configs" ADD CONSTRAINT "messaging_provider_configs_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "billing_profiles" ADD CONSTRAINT "billing_profiles_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_invoices" ADD CONSTRAINT "platform_invoices_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_invoice_items" ADD CONSTRAINT "platform_invoice_items_invoiceId_fkey" FOREIGN KEY ("invoiceId") REFERENCES "platform_invoices"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_banking_details" ADD CONSTRAINT "platform_banking_details_platformSettingsId_fkey" FOREIGN KEY ("platformSettingsId") REFERENCES "platform_settings"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_campaign_messages" ADD CONSTRAINT "platform_campaign_messages_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "platform_campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_lead_activities" ADD CONSTRAINT "platform_lead_activities_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "platform_leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;
