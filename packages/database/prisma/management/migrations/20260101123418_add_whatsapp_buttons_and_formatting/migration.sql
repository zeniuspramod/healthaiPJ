/*
  Warnings:

  - You are about to drop the column `appointmentDuration` on the `tenant_config` table. All the data in the column will be lost.
  - You are about to drop the column `moduleOverrides` on the `tenant_config` table. All the data in the column will be lost.
  - You are about to drop the `SubscriptionPlanPricing` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `api_key_usage_logs` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `audit_logs` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `billing_profiles` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `countries` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `database_backup_schedules` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `database_config_history` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `database_instances` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `email_provider_configs` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `global_whatsapp_templates` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `integration_assignments` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `integration_templates` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `license_types` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `license_usage_logs` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `messaging_provider_configs` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `organization_types` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `platform_banking_details` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `platform_campaign_messages` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `platform_campaigns` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `platform_integrations` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `platform_invoice_items` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `platform_invoices` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `platform_lead_activities` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `platform_leads` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `platform_settings` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `specialties` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `states` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `subscription_licenses` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `subscription_plan_licenses` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `subscription_plans` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `subscriptions` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `super_admin_api_keys` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `super_admin_session_activities` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `super_admin_sessions` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `super_admins` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `tenant_activity_logs` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `tenant_admin_temporary_passwords` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `tenant_metrics` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `tenant_specialties` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `tenants` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `timezones` table. If the table is not empty, all the data it contains will be lost.
  - Added the required column `tenantId` to the `lead_import_batches` table without a default value. This is not possible if the table is not empty.
  - Added the required column `tenantId` to the `security_events` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "DiscountType" AS ENUM ('PERCENTAGE', 'FLAT', 'PACKAGE', 'REFERRAL', 'SEASONAL');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'CARD', 'UPI', 'PARTIAL');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('PENDING', 'PARTIAL', 'PAID', 'REFUNDED');

-- CreateEnum
CREATE TYPE "EquipmentStatus" AS ENUM ('ACTIVE', 'MAINTENANCE', 'OFFLINE');

-- DropForeignKey
ALTER TABLE "SubscriptionPlanPricing" DROP CONSTRAINT "SubscriptionPlanPricing_planId_fkey";

-- DropForeignKey
ALTER TABLE "api_key_usage_logs" DROP CONSTRAINT "api_key_usage_logs_apiKeyId_fkey";

-- DropForeignKey
ALTER TABLE "audit_logs" DROP CONSTRAINT "audit_logs_adminId_fkey";

-- DropForeignKey
ALTER TABLE "billing_profiles" DROP CONSTRAINT "billing_profiles_tenantId_fkey";

-- DropForeignKey
ALTER TABLE "database_backup_schedules" DROP CONSTRAINT "database_backup_schedules_tenantId_fkey";

-- DropForeignKey
ALTER TABLE "database_config_history" DROP CONSTRAINT "database_config_history_changedBy_fkey";

-- DropForeignKey
ALTER TABLE "database_config_history" DROP CONSTRAINT "database_config_history_tenantId_fkey";

-- DropForeignKey
ALTER TABLE "database_instances" DROP CONSTRAINT "database_instances_tenantId_fkey";

-- DropForeignKey
ALTER TABLE "email_provider_configs" DROP CONSTRAINT "email_provider_configs_created_by_fkey";

-- DropForeignKey
ALTER TABLE "integration_assignments" DROP CONSTRAINT "integration_assignments_templateId_fkey";

-- DropForeignKey
ALTER TABLE "integration_assignments" DROP CONSTRAINT "integration_assignments_tenantId_fkey";

-- DropForeignKey
ALTER TABLE "license_usage_logs" DROP CONSTRAINT "license_usage_logs_licenseTypeId_fkey";

-- DropForeignKey
ALTER TABLE "messaging_provider_configs" DROP CONSTRAINT "messaging_provider_configs_tenantId_fkey";

-- DropForeignKey
ALTER TABLE "platform_banking_details" DROP CONSTRAINT "platform_banking_details_platformSettingsId_fkey";

-- DropForeignKey
ALTER TABLE "platform_campaign_messages" DROP CONSTRAINT "platform_campaign_messages_campaignId_fkey";

-- DropForeignKey
ALTER TABLE "platform_integrations" DROP CONSTRAINT "platform_integrations_createdBy_fkey";

-- DropForeignKey
ALTER TABLE "platform_invoice_items" DROP CONSTRAINT "platform_invoice_items_invoiceId_fkey";

-- DropForeignKey
ALTER TABLE "platform_invoices" DROP CONSTRAINT "platform_invoices_tenantId_fkey";

-- DropForeignKey
ALTER TABLE "platform_lead_activities" DROP CONSTRAINT "platform_lead_activities_leadId_fkey";

-- DropForeignKey
ALTER TABLE "states" DROP CONSTRAINT "states_countryCode_fkey";

-- DropForeignKey
ALTER TABLE "subscription_licenses" DROP CONSTRAINT "subscription_licenses_licenseTypeId_fkey";

-- DropForeignKey
ALTER TABLE "subscription_licenses" DROP CONSTRAINT "subscription_licenses_subscriptionId_fkey";

-- DropForeignKey
ALTER TABLE "subscription_plan_licenses" DROP CONSTRAINT "subscription_plan_licenses_licenseTypeId_fkey";

-- DropForeignKey
ALTER TABLE "subscription_plan_licenses" DROP CONSTRAINT "subscription_plan_licenses_planId_fkey";

-- DropForeignKey
ALTER TABLE "subscription_plans" DROP CONSTRAINT "subscription_plans_organizationTypeId_fkey";

-- DropForeignKey
ALTER TABLE "subscriptions" DROP CONSTRAINT "subscriptions_planId_fkey";

-- DropForeignKey
ALTER TABLE "subscriptions" DROP CONSTRAINT "subscriptions_tenantId_fkey";

-- DropForeignKey
ALTER TABLE "super_admin_api_keys" DROP CONSTRAINT "super_admin_api_keys_createdBy_fkey";

-- DropForeignKey
ALTER TABLE "super_admin_session_activities" DROP CONSTRAINT "super_admin_session_activities_sessionId_fkey";

-- DropForeignKey
ALTER TABLE "super_admin_sessions" DROP CONSTRAINT "super_admin_sessions_userId_fkey";

-- DropForeignKey
ALTER TABLE "super_admins" DROP CONSTRAINT "super_admins_createdBy_fkey";

-- DropForeignKey
ALTER TABLE "tenant_activity_logs" DROP CONSTRAINT "tenant_activity_logs_tenantId_fkey";

-- DropForeignKey
ALTER TABLE "tenant_admin_temporary_passwords" DROP CONSTRAINT "tenant_admin_temporary_passwords_createdBy_fkey";

-- DropForeignKey
ALTER TABLE "tenant_admin_temporary_passwords" DROP CONSTRAINT "tenant_admin_temporary_passwords_tenantId_fkey";

-- DropForeignKey
ALTER TABLE "tenant_metrics" DROP CONSTRAINT "tenant_metrics_tenantId_fkey";

-- DropForeignKey
ALTER TABLE "tenant_specialties" DROP CONSTRAINT "tenant_specialties_specialtyId_fkey";

-- DropForeignKey
ALTER TABLE "tenant_specialties" DROP CONSTRAINT "tenant_specialties_tenantId_fkey";

-- DropForeignKey
ALTER TABLE "tenants" DROP CONSTRAINT "tenants_parentTenantId_fkey";

-- AlterTable
ALTER TABLE "lead_import_batches" ADD COLUMN     "tenantId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "security_events" ADD COLUMN     "tenantId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "tenant_config" DROP COLUMN "appointmentDuration",
DROP COLUMN "moduleOverrides",
ALTER COLUMN "currency" SET DEFAULT 'INR',
ALTER COLUMN "dateFormat" SET DEFAULT 'DD/MM/YYYY';

-- DropTable
DROP TABLE "SubscriptionPlanPricing";

-- DropTable
DROP TABLE "api_key_usage_logs";

-- DropTable
DROP TABLE "audit_logs";

-- DropTable
DROP TABLE "billing_profiles";

-- DropTable
DROP TABLE "countries";

-- DropTable
DROP TABLE "database_backup_schedules";

-- DropTable
DROP TABLE "database_config_history";

-- DropTable
DROP TABLE "database_instances";

-- DropTable
DROP TABLE "email_provider_configs";

-- DropTable
DROP TABLE "global_whatsapp_templates";

-- DropTable
DROP TABLE "integration_assignments";

-- DropTable
DROP TABLE "integration_templates";

-- DropTable
DROP TABLE "license_types";

-- DropTable
DROP TABLE "license_usage_logs";

-- DropTable
DROP TABLE "messaging_provider_configs";

-- DropTable
DROP TABLE "organization_types";

-- DropTable
DROP TABLE "platform_banking_details";

-- DropTable
DROP TABLE "platform_campaign_messages";

-- DropTable
DROP TABLE "platform_campaigns";

-- DropTable
DROP TABLE "platform_integrations";

-- DropTable
DROP TABLE "platform_invoice_items";

-- DropTable
DROP TABLE "platform_invoices";

-- DropTable
DROP TABLE "platform_lead_activities";

-- DropTable
DROP TABLE "platform_leads";

-- DropTable
DROP TABLE "platform_settings";

-- DropTable
DROP TABLE "specialties";

-- DropTable
DROP TABLE "states";

-- DropTable
DROP TABLE "subscription_licenses";

-- DropTable
DROP TABLE "subscription_plan_licenses";

-- DropTable
DROP TABLE "subscription_plans";

-- DropTable
DROP TABLE "subscriptions";

-- DropTable
DROP TABLE "super_admin_api_keys";

-- DropTable
DROP TABLE "super_admin_session_activities";

-- DropTable
DROP TABLE "super_admin_sessions";

-- DropTable
DROP TABLE "super_admins";

-- DropTable
DROP TABLE "tenant_activity_logs";

-- DropTable
DROP TABLE "tenant_admin_temporary_passwords";

-- DropTable
DROP TABLE "tenant_metrics";

-- DropTable
DROP TABLE "tenant_specialties";

-- DropTable
DROP TABLE "tenants";

-- DropTable
DROP TABLE "timezones";

-- CreateTable
CREATE TABLE "patients" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "mrn" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "dateOfBirth" TIMESTAMP(3),
    "age" INTEGER,
    "gender" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "aadharNumber" TEXT,
    "abhaId" TEXT,
    "abhaAddress" TEXT,
    "addressLine1" TEXT,
    "addressLine2" TEXT,
    "city" TEXT,
    "state" TEXT,
    "pincode" TEXT,
    "bloodGroup" TEXT,
    "allergies" TEXT,
    "guardianName" TEXT,
    "guardianPhone" TEXT,
    "guardianRelation" TEXT,
    "whatsappConsent" BOOLEAN NOT NULL DEFAULT false,
    "whatsappConsentDate" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "patients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lab_tests" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "subCategory" TEXT,
    "mrp" DOUBLE PRECISION NOT NULL,
    "b2bPrice" DOUBLE PRECISION,
    "homeCollectionCharge" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "sampleType" TEXT NOT NULL,
    "sampleVolume" TEXT,
    "container" TEXT,
    "turnaroundTime" INTEGER NOT NULL,
    "methodology" TEXT,
    "normalRangeMale" TEXT,
    "normalRangeFemale" TEXT,
    "normalRangeChild" TEXT,
    "unit" TEXT,
    "criticalValueMin" DOUBLE PRECISION,
    "criticalValueMax" DOUBLE PRECISION,
    "nablAccredited" BOOLEAN NOT NULL DEFAULT false,
    "nablScopeNumber" TEXT,
    "capAccredited" BOOLEAN NOT NULL DEFAULT false,
    "ayushmanEligible" BOOLEAN NOT NULL DEFAULT false,
    "gstRate" DOUBLE PRECISION NOT NULL DEFAULT 5.0,
    "hsnCode" TEXT,
    "requiresFasting" BOOLEAN NOT NULL DEFAULT false,
    "requiresConsent" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "equipmentId" TEXT,
    "instructions" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lab_tests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_parameters" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "testId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "dataType" TEXT NOT NULL,
    "unit" TEXT,
    "minValue" DOUBLE PRECISION,
    "maxValue" DOUBLE PRECISION,
    "decimalPlaces" INTEGER NOT NULL DEFAULT 2,
    "allowedValues" TEXT,
    "groupName" TEXT,
    "isMandatory" BOOLEAN NOT NULL DEFAULT true,
    "isCritical" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "test_parameters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_parameter_reference_ranges" (
    "id" TEXT NOT NULL,
    "parameterId" TEXT NOT NULL,
    "gender" TEXT,
    "ageMin" INTEGER,
    "ageMax" INTEGER,
    "minValue" DOUBLE PRECISION,
    "maxValue" DOUBLE PRECISION,
    "textValue" TEXT,
    "interpretation" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "test_parameter_reference_ranges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_packages" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL,
    "mrp" DOUBLE PRECISION NOT NULL,
    "individualPrice" DOUBLE PRECISION NOT NULL,
    "discountedPrice" DOUBLE PRECISION,
    "discountPercent" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "b2bPrice" DOUBLE PRECISION,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isCorporate" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "test_packages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "test_package_items" (
    "id" TEXT NOT NULL,
    "packageId" TEXT NOT NULL,
    "testId" TEXT NOT NULL,

    CONSTRAINT "test_package_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointment_slots" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "serviceType" TEXT NOT NULL,
    "doctorId" TEXT,
    "roomId" TEXT,
    "date" TIMESTAMP(3) NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "duration" INTEGER NOT NULL,
    "maxBookings" INTEGER NOT NULL DEFAULT 1,
    "currentBookings" INTEGER NOT NULL DEFAULT 0,
    "generatedFrom" TEXT,
    "templateId" TEXT,
    "userId" TEXT,
    "isOverride" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "appointment_slots_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "appointments" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "appointmentNumber" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "slotId" TEXT,
    "appointmentDate" TIMESTAMP(3) NOT NULL,
    "appointmentTime" TEXT NOT NULL,
    "appointmentType" TEXT NOT NULL DEFAULT 'scheduled',
    "serviceType" TEXT NOT NULL,
    "serviceId" TEXT,
    "doctorId" TEXT,
    "technicianId" TEXT,
    "status" TEXT NOT NULL,
    "chiefComplaint" TEXT,
    "clinicalNotes" TEXT,
    "reminderSent" BOOLEAN NOT NULL DEFAULT false,
    "reminderSentAt" TIMESTAMP(3),
    "checkedInAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "cancellationReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "appointments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lab_orders" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "orderNumber" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "sourceType" TEXT NOT NULL,
    "referringProviderId" TEXT,
    "referringHospitalId" TEXT,
    "corporateId" TEXT,
    "collectionMode" TEXT NOT NULL,
    "collectionAddress" TEXT,
    "collectionDate" TIMESTAMP(3),
    "collectionTimeSlot" TEXT,
    "phlebotomistId" TEXT,
    "routeId" TEXT,
    "barcodeNumber" TEXT,
    "sampleCollectedAt" TIMESTAMP(3),
    "sampleReceivedAt" TIMESTAMP(3),
    "status" TEXT NOT NULL,
    "priority" TEXT NOT NULL DEFAULT 'routine',
    "consentSigned" BOOLEAN NOT NULL DEFAULT false,
    "aadharVerified" BOOLEAN NOT NULL DEFAULT false,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "discountAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "gstAmount" DOUBLE PRECISION NOT NULL,
    "netAmount" DOUBLE PRECISION NOT NULL,
    "paymentStatus" TEXT NOT NULL,
    "queueToken" TEXT,
    "checkedInAt" TIMESTAMP(3),
    "queueJoinedAt" TIMESTAMP(3),
    "sampleCollectionStartedAt" TIMESTAMP(3),
    "processingStartedAt" TIMESTAMP(3),
    "processingCompletedAt" TIMESTAMP(3),
    "resultsVerifiedAt" TIMESTAMP(3),
    "resultsReleasedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "packageId" TEXT,

    CONSTRAINT "lab_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lab_order_items" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "itemType" TEXT NOT NULL,
    "testId" TEXT,
    "packageId" TEXT,
    "name" TEXT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "lab_order_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sample_tracking" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "barcodeNumber" TEXT NOT NULL,
    "sampleType" TEXT NOT NULL,
    "containerType" TEXT,
    "collectedAt" TIMESTAMP(3),
    "collectedBy" TEXT,
    "receivedAt" TIMESTAMP(3),
    "receivedBy" TEXT,
    "processedAt" TIMESTAMP(3),
    "processedBy" TEXT,
    "status" TEXT NOT NULL,
    "rejectionReason" TEXT,
    "temperature" DOUBLE PRECISION,
    "storageLocation" TEXT,
    "chainOfCustody" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sample_tracking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "quality_control" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "testId" TEXT NOT NULL,
    "qcDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "qcLevel" TEXT NOT NULL,
    "lotNumber" TEXT,
    "expectedValue" DOUBLE PRECISION NOT NULL,
    "observedValue" DOUBLE PRECISION NOT NULL,
    "unit" TEXT,
    "withinRange" BOOLEAN NOT NULL,
    "deviation" DOUBLE PRECISION,
    "performedBy" TEXT NOT NULL,
    "instrumentId" TEXT,
    "notes" TEXT,

    CONSTRAINT "quality_control_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lab_results" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "reportNumber" TEXT NOT NULL,
    "reportDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL,
    "verifiedBy" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "deliveryMode" TEXT,
    "deliveredAt" TIMESTAMP(3),
    "hasCriticalValues" BOOLEAN NOT NULL DEFAULT false,
    "criticalNotifiedAt" TIMESTAMP(3),
    "pdfUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "lab_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lab_result_items" (
    "id" TEXT NOT NULL,
    "resultId" TEXT NOT NULL,
    "testId" TEXT NOT NULL,
    "parameterId" TEXT,
    "testName" TEXT NOT NULL,
    "parameter" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "unit" TEXT,
    "normalRange" TEXT,
    "flag" TEXT,
    "isCritical" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "lab_result_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "imaging_services" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "subCategory" TEXT,
    "mrp" DOUBLE PRECISION NOT NULL,
    "b2bPrice" DOUBLE PRECISION,
    "duration" INTEGER NOT NULL,
    "requiresAppointment" BOOLEAN NOT NULL DEFAULT true,
    "requiresContrast" BOOLEAN NOT NULL DEFAULT false,
    "requiresFasting" BOOLEAN NOT NULL DEFAULT false,
    "preparation" TEXT,
    "requiresConsent" BOOLEAN NOT NULL DEFAULT false,
    "radiationExposure" TEXT,
    "equipmentId" TEXT,
    "turnaroundTime" INTEGER NOT NULL DEFAULT 24,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "imaging_services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "imaging_orders" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "orderNumber" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "serviceName" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "clinicalIndication" TEXT NOT NULL,
    "referringProviderId" TEXT,
    "appointmentId" TEXT,
    "scheduledDate" TIMESTAMP(3),
    "status" TEXT NOT NULL,
    "priority" TEXT NOT NULL DEFAULT 'routine',
    "findings" TEXT,
    "impression" TEXT,
    "radiologistId" TEXT,
    "reportedAt" TIMESTAMP(3),
    "dicomUrl" TEXT,
    "imageUrls" JSONB,
    "reportPdfUrl" TEXT,
    "amount" DOUBLE PRECISION NOT NULL,
    "paymentStatus" TEXT NOT NULL,
    "queueToken" TEXT,
    "checkedInAt" TIMESTAMP(3),
    "queueJoinedAt" TIMESTAMP(3),
    "imagingStartedAt" TIMESTAMP(3),
    "imagingCompletedAt" TIMESTAMP(3),
    "reportStartedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "imaging_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "imaging_order_items" (
    "id" TEXT NOT NULL,
    "imagingOrderId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "serviceName" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "price" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "imaging_order_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consultation_services" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "specialty" TEXT NOT NULL,
    "consultationFee" DOUBLE PRECISION NOT NULL,
    "followUpFee" DOUBLE PRECISION,
    "duration" INTEGER NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "consultation_services_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consultations" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "consultationNumber" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "doctorId" TEXT NOT NULL,
    "consultationType" TEXT NOT NULL,
    "appointmentId" TEXT,
    "consultationDate" TIMESTAMP(3) NOT NULL,
    "chiefComplaint" TEXT NOT NULL,
    "history" TEXT,
    "examination" TEXT,
    "diagnosis" TEXT,
    "treatment" TEXT,
    "height" DOUBLE PRECISION,
    "weight" DOUBLE PRECISION,
    "temperature" DOUBLE PRECISION,
    "bloodPressure" TEXT,
    "followUpRequired" BOOLEAN NOT NULL DEFAULT false,
    "followUpDate" TIMESTAMP(3),
    "fee" DOUBLE PRECISION NOT NULL,
    "paymentStatus" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "consultations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prescriptions" (
    "id" TEXT NOT NULL,
    "consultationId" TEXT NOT NULL,
    "medicationName" TEXT NOT NULL,
    "dosage" TEXT NOT NULL,
    "frequency" TEXT NOT NULL,
    "duration" TEXT NOT NULL,
    "instructions" TEXT,

    CONSTRAINT "prescriptions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discounts" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "DiscountType" NOT NULL,
    "value" DOUBLE PRECISION NOT NULL,
    "minOrderValue" DOUBLE PRECISION,
    "applicableTests" TEXT[],
    "validFrom" TIMESTAMP(3) NOT NULL,
    "validTo" TIMESTAMP(3) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "maxUsagePerPatient" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "discounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "discount_applications" (
    "id" TEXT NOT NULL,
    "discountId" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "amountSaved" DOUBLE PRECISION NOT NULL,
    "appliedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "discount_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "orderId" TEXT,
    "appointmentId" TEXT,
    "patientId" TEXT NOT NULL,
    "totalAmount" DOUBLE PRECISION NOT NULL,
    "paidAmount" DOUBLE PRECISION NOT NULL,
    "balanceAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "paymentMethod" "PaymentMethod" NOT NULL,
    "paymentStatus" "PaymentStatus" NOT NULL,
    "upiTransactionId" TEXT,
    "upiId" TEXT,
    "cardLast4" TEXT,
    "cardType" TEXT,
    "cashReceived" DOUBLE PRECISION,
    "changeGiven" DOUBLE PRECISION,
    "collectedBy" TEXT NOT NULL,
    "collectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "receiptNumber" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "equipment" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "type" TEXT NOT NULL,
    "manufacturer" TEXT,
    "model" TEXT,
    "serialNumber" TEXT,
    "availableFrom" TEXT,
    "availableTo" TEXT,
    "maintenanceSlots" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "maxCapacity" INTEGER NOT NULL DEFAULT 1,
    "currentLoad" INTEGER NOT NULL DEFAULT 0,
    "status" "EquipmentStatus" NOT NULL DEFAULT 'ACTIVE',
    "purchaseDate" TIMESTAMP(3),
    "warrantyExpiry" TIMESTAMP(3),
    "lastServiceDate" TIMESTAMP(3),
    "nextServiceDate" TIMESTAMP(3),
    "location" TEXT,
    "department" TEXT,
    "requiresCalibration" BOOLEAN NOT NULL DEFAULT false,
    "calibrationFrequency" INTEGER,
    "lastCalibrationDate" TIMESTAMP(3),
    "notes" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "equipment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "slot_availability" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "machineId" TEXT,
    "maxCapacity" INTEGER NOT NULL,
    "currentBookings" INTEGER NOT NULL DEFAULT 0,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "requiresFasting" BOOLEAN NOT NULL DEFAULT false,
    "testTypes" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "slot_availability_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "referring_providers" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "hospitalName" TEXT,
    "hospitalId" TEXT,
    "address" TEXT,
    "city" TEXT,
    "state" TEXT,
    "commissionType" TEXT NOT NULL,
    "commissionValue" DOUBLE PRECISION NOT NULL,
    "bankName" TEXT,
    "accountNumber" TEXT,
    "ifscCode" TEXT,
    "panNumber" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "referring_providers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commission_ledger" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "orderId" TEXT,
    "month" TEXT NOT NULL,
    "orderAmount" DOUBLE PRECISION NOT NULL,
    "commissionAmount" DOUBLE PRECISION NOT NULL,
    "tdsAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "netPayable" DOUBLE PRECISION NOT NULL,
    "status" TEXT NOT NULL,
    "paidAt" TIMESTAMP(3),
    "paymentMode" TEXT,
    "transactionRef" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "commission_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "avatar" TEXT,
    "role" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "staffType" TEXT,
    "specialty" TEXT,
    "qualification" TEXT,
    "registrationNo" TEXT,
    "workingDays" JSONB,
    "workingHours" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_sessions" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "portal" TEXT NOT NULL,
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

    CONSTRAINT "user_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_session_activities" (
    "id" TEXT NOT NULL,
    "sessionId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "endpoint" TEXT,
    "method" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "statusCode" INTEGER,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_session_activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_schedules" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "scheduleType" TEXT NOT NULL,
    "effectiveFrom" TIMESTAMP(3) NOT NULL,
    "effectiveTo" TIMESTAMP(3),
    "dayOfWeek" INTEGER NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "breaks" JSONB,
    "serviceTypes" TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_schedules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "holidays" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "holidayType" TEXT NOT NULL,
    "isRecurring" BOOLEAN NOT NULL DEFAULT false,
    "recurrencePattern" JSONB,
    "affectedServices" TEXT[],
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "holidays_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "slot_templates" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "serviceType" TEXT NOT NULL,
    "duration" INTEGER NOT NULL,
    "bufferTime" INTEGER NOT NULL DEFAULT 0,
    "maxBookings" INTEGER NOT NULL DEFAULT 1,
    "timeRanges" JSONB NOT NULL,
    "daysOfWeek" INTEGER[],
    "autoGenerate" BOOLEAN NOT NULL DEFAULT false,
    "generateDaysAhead" INTEGER NOT NULL DEFAULT 30,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "slot_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "campaigns" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "type" TEXT NOT NULL,
    "objective" TEXT NOT NULL,
    "targetAudience" JSONB NOT NULL,
    "estimatedReach" INTEGER,
    "channels" TEXT[],
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3),
    "status" TEXT NOT NULL,
    "whatsappTemplate" TEXT,
    "smsTemplate" TEXT,
    "emailSubject" TEXT,
    "emailTemplate" TEXT,
    "offerType" TEXT,
    "offerValue" TEXT,
    "offerCode" TEXT,
    "sentCount" INTEGER NOT NULL DEFAULT 0,
    "deliveredCount" INTEGER NOT NULL DEFAULT 0,
    "openedCount" INTEGER NOT NULL DEFAULT 0,
    "clickedCount" INTEGER NOT NULL DEFAULT 0,
    "convertedCount" INTEGER NOT NULL DEFAULT 0,
    "revenue" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "campaigns_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "campaign_messages" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "campaignId" TEXT NOT NULL,
    "recipientType" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "recipientName" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "channel" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "scheduledAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "readAt" TIMESTAMP(3),
    "clickedAt" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),
    "errorMessage" TEXT,
    "externalId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "campaign_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "leads" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "whatsappNumber" TEXT,
    "age" INTEGER,
    "gender" TEXT,
    "city" TEXT,
    "pincode" TEXT,
    "source" TEXT NOT NULL,
    "sourceDetails" JSONB,
    "status" TEXT NOT NULL,
    "score" INTEGER NOT NULL DEFAULT 0,
    "interestedTests" TEXT[],
    "interestedPackages" TEXT[],
    "preferredDate" TIMESTAMP(3),
    "preferredTime" TEXT,
    "budget" TEXT,
    "assignedTo" TEXT,
    "assignedAt" TIMESTAMP(3),
    "convertedToPatient" BOOLEAN NOT NULL DEFAULT false,
    "patientId" TEXT,
    "convertedAt" TIMESTAMP(3),
    "whatsappConsent" BOOLEAN NOT NULL DEFAULT false,
    "smsConsent" BOOLEAN NOT NULL DEFAULT false,
    "emailConsent" BOOLEAN NOT NULL DEFAULT false,
    "lastContactedAt" TIMESTAMP(3),
    "nextFollowUpAt" TIMESTAMP(3),
    "notes" TEXT,
    "importBatchId" TEXT,
    "importedAt" TIMESTAMP(3),
    "importedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "leads_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "lead_activities" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "content" TEXT,
    "outcome" TEXT,
    "performedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "lead_activities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "whatsapp_conversations" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "phoneNumber" TEXT NOT NULL,
    "patientId" TEXT,
    "leadId" TEXT,
    "sessionId" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "context" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastMessageAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "whatsapp_conversations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "whatsapp_messages" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "messageType" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "mediaUrl" TEXT,
    "waMessageId" TEXT,
    "waStatus" TEXT,
    "detectedIntent" TEXT,
    "confidence" DOUBLE PRECISION,
    "entities" JSONB,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "whatsapp_messages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "whatsapp_templates" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "language" TEXT NOT NULL DEFAULT 'en',
    "header" TEXT,
    "body" TEXT NOT NULL,
    "footer" TEXT,
    "buttons" JSONB,
    "buttonType" TEXT,
    "useRichFormatting" BOOLEAN NOT NULL DEFAULT true,
    "globalTemplateId" TEXT,
    "isCustom" BOOLEAN NOT NULL DEFAULT false,
    "variables" TEXT[],
    "waTemplateId" TEXT,
    "waStatus" TEXT,
    "includeClinicName" BOOLEAN NOT NULL DEFAULT true,
    "includeLocation" BOOLEAN NOT NULL DEFAULT true,
    "customSignature" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "whatsapp_templates_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scheduled_reminders" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "channels" TEXT[],
    "whatsappContent" TEXT,
    "smsContent" TEXT,
    "emailSubject" TEXT,
    "emailContent" TEXT,
    "scheduledAt" TIMESTAMP(3) NOT NULL,
    "sentAt" TIMESTAMP(3),
    "status" TEXT NOT NULL,
    "deliveryStatus" JSONB,
    "appointmentId" TEXT,
    "labOrderId" TEXT,
    "imagingOrderId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "scheduled_reminders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "message_queue" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "recipientType" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "channel" TEXT NOT NULL,
    "messageType" TEXT NOT NULL,
    "subject" TEXT,
    "content" TEXT NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 5,
    "scheduledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 3,
    "sentAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "failedAt" TIMESTAMP(3),
    "errorMessage" TEXT,
    "externalId" TEXT,
    "campaignId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "message_queue_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "patients_mrn_key" ON "patients"("mrn");

-- CreateIndex
CREATE UNIQUE INDEX "patients_abhaId_key" ON "patients"("abhaId");

-- CreateIndex
CREATE INDEX "patients_tenantId_idx" ON "patients"("tenantId");

-- CreateIndex
CREATE INDEX "patients_phone_idx" ON "patients"("phone");

-- CreateIndex
CREATE INDEX "patients_abhaId_idx" ON "patients"("abhaId");

-- CreateIndex
CREATE UNIQUE INDEX "lab_tests_code_key" ON "lab_tests"("code");

-- CreateIndex
CREATE INDEX "lab_tests_tenantId_idx" ON "lab_tests"("tenantId");

-- CreateIndex
CREATE INDEX "lab_tests_category_idx" ON "lab_tests"("category");

-- CreateIndex
CREATE INDEX "test_parameters_tenantId_idx" ON "test_parameters"("tenantId");

-- CreateIndex
CREATE INDEX "test_parameters_testId_idx" ON "test_parameters"("testId");

-- CreateIndex
CREATE UNIQUE INDEX "test_parameters_testId_code_key" ON "test_parameters"("testId", "code");

-- CreateIndex
CREATE INDEX "test_parameter_reference_ranges_parameterId_idx" ON "test_parameter_reference_ranges"("parameterId");

-- CreateIndex
CREATE UNIQUE INDEX "test_packages_code_key" ON "test_packages"("code");

-- CreateIndex
CREATE INDEX "test_packages_tenantId_idx" ON "test_packages"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "test_package_items_packageId_testId_key" ON "test_package_items"("packageId", "testId");

-- CreateIndex
CREATE INDEX "appointment_slots_tenantId_idx" ON "appointment_slots"("tenantId");

-- CreateIndex
CREATE INDEX "appointment_slots_date_idx" ON "appointment_slots"("date");

-- CreateIndex
CREATE INDEX "appointment_slots_serviceType_idx" ON "appointment_slots"("serviceType");

-- CreateIndex
CREATE INDEX "appointment_slots_templateId_idx" ON "appointment_slots"("templateId");

-- CreateIndex
CREATE INDEX "appointment_slots_userId_idx" ON "appointment_slots"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "appointments_appointmentNumber_key" ON "appointments"("appointmentNumber");

-- CreateIndex
CREATE INDEX "appointments_tenantId_idx" ON "appointments"("tenantId");

-- CreateIndex
CREATE INDEX "appointments_patientId_idx" ON "appointments"("patientId");

-- CreateIndex
CREATE INDEX "appointments_appointmentDate_idx" ON "appointments"("appointmentDate");

-- CreateIndex
CREATE INDEX "appointments_status_idx" ON "appointments"("status");

-- CreateIndex
CREATE INDEX "appointments_appointmentType_idx" ON "appointments"("appointmentType");

-- CreateIndex
CREATE INDEX "appointments_serviceType_idx" ON "appointments"("serviceType");

-- CreateIndex
CREATE UNIQUE INDEX "lab_orders_orderNumber_key" ON "lab_orders"("orderNumber");

-- CreateIndex
CREATE UNIQUE INDEX "lab_orders_barcodeNumber_key" ON "lab_orders"("barcodeNumber");

-- CreateIndex
CREATE UNIQUE INDEX "lab_orders_queueToken_key" ON "lab_orders"("queueToken");

-- CreateIndex
CREATE INDEX "lab_orders_tenantId_idx" ON "lab_orders"("tenantId");

-- CreateIndex
CREATE INDEX "lab_orders_patientId_idx" ON "lab_orders"("patientId");

-- CreateIndex
CREATE INDEX "lab_orders_status_idx" ON "lab_orders"("status");

-- CreateIndex
CREATE INDEX "lab_orders_orderNumber_idx" ON "lab_orders"("orderNumber");

-- CreateIndex
CREATE INDEX "lab_order_items_orderId_idx" ON "lab_order_items"("orderId");

-- CreateIndex
CREATE UNIQUE INDEX "sample_tracking_barcodeNumber_key" ON "sample_tracking"("barcodeNumber");

-- CreateIndex
CREATE INDEX "sample_tracking_tenantId_idx" ON "sample_tracking"("tenantId");

-- CreateIndex
CREATE INDEX "sample_tracking_orderId_idx" ON "sample_tracking"("orderId");

-- CreateIndex
CREATE INDEX "sample_tracking_barcodeNumber_idx" ON "sample_tracking"("barcodeNumber");

-- CreateIndex
CREATE INDEX "quality_control_tenantId_idx" ON "quality_control"("tenantId");

-- CreateIndex
CREATE INDEX "quality_control_testId_idx" ON "quality_control"("testId");

-- CreateIndex
CREATE INDEX "quality_control_qcDate_idx" ON "quality_control"("qcDate");

-- CreateIndex
CREATE UNIQUE INDEX "lab_results_reportNumber_key" ON "lab_results"("reportNumber");

-- CreateIndex
CREATE INDEX "lab_results_tenantId_idx" ON "lab_results"("tenantId");

-- CreateIndex
CREATE INDEX "lab_results_orderId_idx" ON "lab_results"("orderId");

-- CreateIndex
CREATE INDEX "lab_results_patientId_idx" ON "lab_results"("patientId");

-- CreateIndex
CREATE INDEX "lab_result_items_resultId_idx" ON "lab_result_items"("resultId");

-- CreateIndex
CREATE UNIQUE INDEX "imaging_services_code_key" ON "imaging_services"("code");

-- CreateIndex
CREATE INDEX "imaging_services_tenantId_idx" ON "imaging_services"("tenantId");

-- CreateIndex
CREATE INDEX "imaging_services_category_idx" ON "imaging_services"("category");

-- CreateIndex
CREATE UNIQUE INDEX "imaging_orders_orderNumber_key" ON "imaging_orders"("orderNumber");

-- CreateIndex
CREATE UNIQUE INDEX "imaging_orders_queueToken_key" ON "imaging_orders"("queueToken");

-- CreateIndex
CREATE INDEX "imaging_orders_tenantId_idx" ON "imaging_orders"("tenantId");

-- CreateIndex
CREATE INDEX "imaging_orders_patientId_idx" ON "imaging_orders"("patientId");

-- CreateIndex
CREATE INDEX "imaging_orders_status_idx" ON "imaging_orders"("status");

-- CreateIndex
CREATE INDEX "imaging_order_items_imagingOrderId_idx" ON "imaging_order_items"("imagingOrderId");

-- CreateIndex
CREATE INDEX "consultation_services_tenantId_idx" ON "consultation_services"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "consultations_consultationNumber_key" ON "consultations"("consultationNumber");

-- CreateIndex
CREATE INDEX "consultations_tenantId_idx" ON "consultations"("tenantId");

-- CreateIndex
CREATE INDEX "consultations_patientId_idx" ON "consultations"("patientId");

-- CreateIndex
CREATE INDEX "consultations_consultationDate_idx" ON "consultations"("consultationDate");

-- CreateIndex
CREATE INDEX "prescriptions_consultationId_idx" ON "prescriptions"("consultationId");

-- CreateIndex
CREATE INDEX "discounts_tenantId_idx" ON "discounts"("tenantId");

-- CreateIndex
CREATE INDEX "discounts_isActive_idx" ON "discounts"("isActive");

-- CreateIndex
CREATE INDEX "discounts_validFrom_validTo_idx" ON "discounts"("validFrom", "validTo");

-- CreateIndex
CREATE INDEX "discount_applications_discountId_idx" ON "discount_applications"("discountId");

-- CreateIndex
CREATE INDEX "discount_applications_orderId_idx" ON "discount_applications"("orderId");

-- CreateIndex
CREATE INDEX "discount_applications_patientId_idx" ON "discount_applications"("patientId");

-- CreateIndex
CREATE UNIQUE INDEX "payments_receiptNumber_key" ON "payments"("receiptNumber");

-- CreateIndex
CREATE INDEX "payments_tenantId_idx" ON "payments"("tenantId");

-- CreateIndex
CREATE INDEX "payments_orderId_idx" ON "payments"("orderId");

-- CreateIndex
CREATE INDEX "payments_appointmentId_idx" ON "payments"("appointmentId");

-- CreateIndex
CREATE INDEX "payments_patientId_idx" ON "payments"("patientId");

-- CreateIndex
CREATE INDEX "payments_paymentStatus_idx" ON "payments"("paymentStatus");

-- CreateIndex
CREATE INDEX "payments_receiptNumber_idx" ON "payments"("receiptNumber");

-- CreateIndex
CREATE UNIQUE INDEX "equipment_code_key" ON "equipment"("code");

-- CreateIndex
CREATE INDEX "equipment_tenantId_idx" ON "equipment"("tenantId");

-- CreateIndex
CREATE INDEX "equipment_type_idx" ON "equipment"("type");

-- CreateIndex
CREATE INDEX "equipment_status_idx" ON "equipment"("status");

-- CreateIndex
CREATE INDEX "slot_availability_tenantId_idx" ON "slot_availability"("tenantId");

-- CreateIndex
CREATE INDEX "slot_availability_date_idx" ON "slot_availability"("date");

-- CreateIndex
CREATE INDEX "slot_availability_isAvailable_idx" ON "slot_availability"("isAvailable");

-- CreateIndex
CREATE UNIQUE INDEX "slot_availability_tenantId_date_startTime_machineId_key" ON "slot_availability"("tenantId", "date", "startTime", "machineId");

-- CreateIndex
CREATE INDEX "referring_providers_tenantId_idx" ON "referring_providers"("tenantId");

-- CreateIndex
CREATE INDEX "referring_providers_phone_idx" ON "referring_providers"("phone");

-- CreateIndex
CREATE INDEX "commission_ledger_tenantId_idx" ON "commission_ledger"("tenantId");

-- CreateIndex
CREATE INDEX "commission_ledger_providerId_idx" ON "commission_ledger"("providerId");

-- CreateIndex
CREATE INDEX "commission_ledger_month_idx" ON "commission_ledger"("month");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_tenantId_idx" ON "users"("tenantId");

-- CreateIndex
CREATE INDEX "users_email_idx" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_role_idx" ON "users"("role");

-- CreateIndex
CREATE UNIQUE INDEX "user_sessions_sessionToken_key" ON "user_sessions"("sessionToken");

-- CreateIndex
CREATE UNIQUE INDEX "user_sessions_refreshToken_key" ON "user_sessions"("refreshToken");

-- CreateIndex
CREATE INDEX "user_sessions_tenantId_idx" ON "user_sessions"("tenantId");

-- CreateIndex
CREATE INDEX "user_sessions_userId_idx" ON "user_sessions"("userId");

-- CreateIndex
CREATE INDEX "user_sessions_sessionToken_idx" ON "user_sessions"("sessionToken");

-- CreateIndex
CREATE INDEX "user_sessions_portal_idx" ON "user_sessions"("portal");

-- CreateIndex
CREATE INDEX "user_sessions_isActive_expiresAt_idx" ON "user_sessions"("isActive", "expiresAt");

-- CreateIndex
CREATE INDEX "user_session_activities_sessionId_idx" ON "user_session_activities"("sessionId");

-- CreateIndex
CREATE INDEX "user_session_activities_timestamp_idx" ON "user_session_activities"("timestamp");

-- CreateIndex
CREATE INDEX "user_schedules_tenantId_userId_effectiveFrom_idx" ON "user_schedules"("tenantId", "userId", "effectiveFrom");

-- CreateIndex
CREATE INDEX "user_schedules_tenantId_dayOfWeek_isActive_idx" ON "user_schedules"("tenantId", "dayOfWeek", "isActive");

-- CreateIndex
CREATE INDEX "holidays_tenantId_startDate_endDate_idx" ON "holidays"("tenantId", "startDate", "endDate");

-- CreateIndex
CREATE INDEX "holidays_tenantId_isActive_idx" ON "holidays"("tenantId", "isActive");

-- CreateIndex
CREATE INDEX "slot_templates_tenantId_serviceType_isActive_idx" ON "slot_templates"("tenantId", "serviceType", "isActive");

-- CreateIndex
CREATE INDEX "campaigns_tenantId_status_idx" ON "campaigns"("tenantId", "status");

-- CreateIndex
CREATE INDEX "campaigns_type_idx" ON "campaigns"("type");

-- CreateIndex
CREATE INDEX "campaign_messages_campaignId_idx" ON "campaign_messages"("campaignId");

-- CreateIndex
CREATE INDEX "campaign_messages_tenantId_status_idx" ON "campaign_messages"("tenantId", "status");

-- CreateIndex
CREATE INDEX "campaign_messages_recipientId_idx" ON "campaign_messages"("recipientId");

-- CreateIndex
CREATE UNIQUE INDEX "leads_patientId_key" ON "leads"("patientId");

-- CreateIndex
CREATE INDEX "leads_tenantId_status_idx" ON "leads"("tenantId", "status");

-- CreateIndex
CREATE INDEX "leads_phone_idx" ON "leads"("phone");

-- CreateIndex
CREATE INDEX "leads_source_idx" ON "leads"("source");

-- CreateIndex
CREATE INDEX "leads_score_idx" ON "leads"("score");

-- CreateIndex
CREATE INDEX "leads_importBatchId_idx" ON "leads"("importBatchId");

-- CreateIndex
CREATE INDEX "lead_activities_leadId_idx" ON "lead_activities"("leadId");

-- CreateIndex
CREATE INDEX "lead_activities_tenantId_idx" ON "lead_activities"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "whatsapp_conversations_sessionId_key" ON "whatsapp_conversations"("sessionId");

-- CreateIndex
CREATE INDEX "whatsapp_conversations_tenantId_isActive_idx" ON "whatsapp_conversations"("tenantId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "whatsapp_conversations_tenantId_phoneNumber_key" ON "whatsapp_conversations"("tenantId", "phoneNumber");

-- CreateIndex
CREATE UNIQUE INDEX "whatsapp_messages_waMessageId_key" ON "whatsapp_messages"("waMessageId");

-- CreateIndex
CREATE INDEX "whatsapp_messages_conversationId_idx" ON "whatsapp_messages"("conversationId");

-- CreateIndex
CREATE INDEX "whatsapp_messages_direction_idx" ON "whatsapp_messages"("direction");

-- CreateIndex
CREATE INDEX "whatsapp_templates_tenantId_category_idx" ON "whatsapp_templates"("tenantId", "category");

-- CreateIndex
CREATE UNIQUE INDEX "whatsapp_templates_tenantId_name_key" ON "whatsapp_templates"("tenantId", "name");

-- CreateIndex
CREATE INDEX "scheduled_reminders_tenantId_status_idx" ON "scheduled_reminders"("tenantId", "status");

-- CreateIndex
CREATE INDEX "scheduled_reminders_patientId_idx" ON "scheduled_reminders"("patientId");

-- CreateIndex
CREATE INDEX "scheduled_reminders_scheduledAt_idx" ON "scheduled_reminders"("scheduledAt");

-- CreateIndex
CREATE INDEX "message_queue_tenantId_status_idx" ON "message_queue"("tenantId", "status");

-- CreateIndex
CREATE INDEX "message_queue_scheduledAt_idx" ON "message_queue"("scheduledAt");

-- CreateIndex
CREATE INDEX "message_queue_priority_idx" ON "message_queue"("priority");

-- CreateIndex
CREATE INDEX "lead_import_batches_tenantId_idx" ON "lead_import_batches"("tenantId");

-- CreateIndex
CREATE INDEX "security_events_tenantId_idx" ON "security_events"("tenantId");

-- AddForeignKey
ALTER TABLE "lab_tests" ADD CONSTRAINT "lab_tests_equipmentId_fkey" FOREIGN KEY ("equipmentId") REFERENCES "equipment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_parameters" ADD CONSTRAINT "test_parameters_testId_fkey" FOREIGN KEY ("testId") REFERENCES "lab_tests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_parameter_reference_ranges" ADD CONSTRAINT "test_parameter_reference_ranges_parameterId_fkey" FOREIGN KEY ("parameterId") REFERENCES "test_parameters"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_package_items" ADD CONSTRAINT "test_package_items_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "test_packages"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "test_package_items" ADD CONSTRAINT "test_package_items_testId_fkey" FOREIGN KEY ("testId") REFERENCES "lab_tests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_slots" ADD CONSTRAINT "appointment_slots_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "slot_templates"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointment_slots" ADD CONSTRAINT "appointment_slots_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_slotId_fkey" FOREIGN KEY ("slotId") REFERENCES "appointment_slots"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lab_orders" ADD CONSTRAINT "lab_orders_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lab_orders" ADD CONSTRAINT "lab_orders_referringProviderId_fkey" FOREIGN KEY ("referringProviderId") REFERENCES "referring_providers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lab_orders" ADD CONSTRAINT "lab_orders_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "test_packages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lab_order_items" ADD CONSTRAINT "lab_order_items_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "lab_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lab_order_items" ADD CONSTRAINT "lab_order_items_testId_fkey" FOREIGN KEY ("testId") REFERENCES "lab_tests"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lab_order_items" ADD CONSTRAINT "lab_order_items_packageId_fkey" FOREIGN KEY ("packageId") REFERENCES "test_packages"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sample_tracking" ADD CONSTRAINT "sample_tracking_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "lab_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quality_control" ADD CONSTRAINT "quality_control_testId_fkey" FOREIGN KEY ("testId") REFERENCES "lab_tests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lab_results" ADD CONSTRAINT "lab_results_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "lab_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lab_results" ADD CONSTRAINT "lab_results_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lab_result_items" ADD CONSTRAINT "lab_result_items_resultId_fkey" FOREIGN KEY ("resultId") REFERENCES "lab_results"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "imaging_services" ADD CONSTRAINT "imaging_services_equipmentId_fkey" FOREIGN KEY ("equipmentId") REFERENCES "equipment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "imaging_orders" ADD CONSTRAINT "imaging_orders_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "imaging_orders" ADD CONSTRAINT "imaging_orders_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "imaging_services"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "imaging_orders" ADD CONSTRAINT "imaging_orders_referringProviderId_fkey" FOREIGN KEY ("referringProviderId") REFERENCES "referring_providers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "imaging_order_items" ADD CONSTRAINT "imaging_order_items_imagingOrderId_fkey" FOREIGN KEY ("imagingOrderId") REFERENCES "imaging_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "imaging_order_items" ADD CONSTRAINT "imaging_order_items_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "imaging_services"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consultations" ADD CONSTRAINT "consultations_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "patients"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consultations" ADD CONSTRAINT "consultations_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "consultation_services"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prescriptions" ADD CONSTRAINT "prescriptions_consultationId_fkey" FOREIGN KEY ("consultationId") REFERENCES "consultations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discount_applications" ADD CONSTRAINT "discount_applications_discountId_fkey" FOREIGN KEY ("discountId") REFERENCES "discounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "discount_applications" ADD CONSTRAINT "discount_applications_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "lab_orders"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "slot_availability" ADD CONSTRAINT "slot_availability_machineId_fkey" FOREIGN KEY ("machineId") REFERENCES "equipment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commission_ledger" ADD CONSTRAINT "commission_ledger_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "referring_providers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_sessions" ADD CONSTRAINT "user_sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_session_activities" ADD CONSTRAINT "user_session_activities_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "user_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_schedules" ADD CONSTRAINT "user_schedules_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "campaign_messages" ADD CONSTRAINT "campaign_messages_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "lead_activities" ADD CONSTRAINT "lead_activities_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "leads"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "whatsapp_messages" ADD CONSTRAINT "whatsapp_messages_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "whatsapp_conversations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
