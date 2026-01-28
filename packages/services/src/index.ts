export * from "./patient-service";
export * from "./appointment-service";
export * from "./utils/mrn-generator";
export * from "./utils/diagnostic-mrn-generator";
export * from "./auth-service";
export * from "./medical-record-service";
export * from "./token-service";
export * from "./rate-list-service";
export * from "./patient-comms-service";

// Session Management
export * from "./auth/session-service";
export * from "./auth/session-config";
export * from "./auth/session-types";
export * from "./auth/session-init";
export * from "./auth/portal-adapters";
export * from "./infrastructure/redis-client";

// Unified Auth Gateway Services
export * from "./auth/user-creation-service";
export * from "./auth/user-resolver-service";
export * from "./auth/session-service";
export * from "./auth/cross-portal-session-service";
export * from "./auth/auth-identity-service";
export * from "./auth/mfa-service";
export * from "./auth/password-migration-service";
export * from "./auth/verification-token-service";

// Security Services
export * from "./security/rate-limiter";

// Admin Services
export * from "./admin/super-admin-service";

// Platform Services (Server-Safe)
export * from "./platform/tenant-service";
export * from "./platform/audit-service";
export * from "./platform/tenant-hierarchy-service";
export * from "./platform/administrator-provisioning-service";
export * from "./platform/tenant-notification-service";
export * from "./platform/appointment-notification-service";
export * from "./platform/subdomain-service";
export * from "./platform/tenant-diagnostic-service";
export * from "./platform/cleanup-orchestration-service";

// Diagnostic Services
export * from "./diagnostic/equipment-service";
export * from "./platform/communication-template-service";
export * from "./platform/platform-integration-service";

export * from "./platform/tenant-config-service";
export * from "./platform/billing-service";
export * from "./platform/user-service";
export { LicenseValidationService } from "./platform/license-validation-service";
export { PlatformCampaignService } from "./platform/platform-campaign-service";
export { PlatformLeadService } from "./platform/platform-lead-service";
export { StorageService } from "./platform/storage-service";

// Analytics Services
export * from "./platform/analytics/base-analytics";
export * from "./platform/analytics/dashboard-analytics";
export * from "./platform/analytics/chart-analytics";
export * from "./platform/analytics/tenant-analytics";
export * from "./platform/analytics/dashboard-visualization";
export * from "./platform/analytics/revenue-analytics";
export * from "./shared/cache-service";
export * from "./shared/export-service";
export * from "./shared/csv-import-service";

// Integration Services
export * from "./integrations/integration-configuration-service";
export * from "./integrations/integration-inheritance-service";
export * from "./integrations/encryption";

// Voice Agent Services
export * from "./voice-agent/orchestrator";
export * from "./voice-agent/tool-registry";
export * from "./voice-agent/tools";
export * from "./voice-agent/browser-voice-test-orchestrator";

// Omni-Channel Agent Services
export * from "./omni-agent";

// Re-export Integration Adapters & Types from @healthai/integrations
export * from "@healthai/integrations";

// Telehealth
export * from "./telehealth-service";

// Diagnostic Services
export { AppointmentService as DiagnosticAppointmentService } from "./diagnostic/appointment-service";
export * from "./diagnostic/lab-order-service";
export * from "./diagnostic/lab-test-service";
export { ImagingOrderService } from "./diagnostic/imaging-order-service";
export * from "./diagnostic/imaging-service-service";
export { DiagnosticPatientService } from "./diagnostic/diagnostic-patient-service";
export { ReferringProviderService } from "./diagnostic/referring-provider-service";
export { StateService } from "./diagnostic/state-service";
export { CommissionService } from "./diagnostic/commission-service";
export { TestParameterService } from "./diagnostic/test-parameter-service";
export * from "./diagnostic/result-delivery-service";
export * from "./diagnostic/package-service";
export * from "./diagnostic/discount-service";
export { PaymentService } from "./diagnostic/payment-service";
export { ResultService } from "./diagnostic/result-service";
export { NotificationService } from "./diagnostic/notification-service";
export * from "./diagnostic/slot-management-service";
export { QueueService } from "./diagnostic/queue-service";
export { UserScheduleService } from "./diagnostic/user-schedule-service";
// export * from './diagnostic/appointment-service' // already exported? checking duplicates
export * from "./diagnostic/lab-order-service";
export * from "./diagnostic/imaging-order-service";
export { SlotGenerationService } from "./diagnostic/slot-generation-service";
export { HolidayService } from "./diagnostic/holiday-service";
export { ScheduleService } from "./diagnostic/schedule-service";
export { SlotTemplateService } from "./diagnostic/slot-template-service";
// Server-only exports (safe for Next.js API routes, but NOT for client components)
// Note: queue-processor uses BullMQ and must stay commented out
export { MessageQueueService } from "./diagnostic/message-queue-service";
export { ReminderService } from "./diagnostic/reminder-service";
// export * from './diagnostic/queue-processor' // Keep commented - uses BullMQ
export { CampaignService } from "./diagnostic/campaign-service";
export { LeadService } from "./diagnostic/lead-service";
export { EquipmentService } from "./diagnostic/equipment-service";
export type {
  CreateEquipmentData,
  EquipmentFilters,
} from "./diagnostic/equipment-service";
export { InventoryService } from "./diagnostic/inventory-service";
export type {
  CreateInventoryItemData,
  StockMovementData,
  CreateBatchData,
  InventoryFilters,
} from "./diagnostic/inventory-service";
export { VendorService } from "./diagnostic/vendor-service";
export type { CreateVendorData } from "./diagnostic/vendor-service";
export { PurchaseOrderService } from "./diagnostic/purchase-order-service";
export { WhatsAppBotService } from "./diagnostic/whatsapp-bot-service";
export { WhatsAppTemplateService } from "./diagnostic/whatsapp-template-service";
export { SeedService } from "./diagnostic/seed-service";
export { CapacityService } from "./diagnostic/capacity-service";
export type {
  CreateCapacityBlockInput,
  CapacityAvailability,
  CapacityBlockFilters,
  PaginatedCapacityBlocks,
} from "./diagnostic/capacity-service";
export { HomeCollectionService } from "./diagnostic/home-collection-service";
export { UnifiedAppointmentService } from "./diagnostic/unified-appointment-service";
export { DashboardService } from "./diagnostic/dashboard-service";
export type {
  DashboardStats,
  AnalyticsMetrics,
  AppointmentStats,
  LabOrderStats,
  RevenueStats,
  CommissionStats,
} from "./diagnostic/dashboard-service";
export { DiagnosticAnalyticsService } from "./diagnostic/diagnostic-analytics-service";
export type {
  AnalyticsFilters,
  AnalyticsResponse,
} from "./diagnostic/diagnostic-analytics-service";
export { DiagnosticConfigService } from "./diagnostic/diagnostic-config-service";
export type {
  ConfigResponse,
  UpdateConfigInput,
} from "./diagnostic/diagnostic-config-service";
export { DiagnosticIntegrationService } from "./diagnostic/diagnostic-integration-service";
export type {
  IntegrationFilters,
  GetIntegrationsResponse,
  AvailableIntegration,
  ConfigField,
  CreateIntegrationInput,
} from "./diagnostic/diagnostic-integration-service";
export { DiagnosticServiceableAreaService } from "./diagnostic/diagnostic-serviceable-area-service";
export type {
  ServiceableAreaFilters,
  ServiceableAreaFromSchema,
  CreateServiceableAreaInput,
  UpdateServiceableAreaInput,
} from "./diagnostic/diagnostic-serviceable-area-service";
export { TestCatalogService } from "./diagnostic/test-catalog-service";
export type {
  TestCatalogItem,
  TestCatalogFilters,
} from "./diagnostic/test-catalog-service";

// Utils
export * from "./utils/calendar";

// API Clients
export * from "./api-clients/super-admin-api-client";

// Re-export types from Database (Application Schema)
import {
  ApplicationTypes,
  ManagementTypes,
  DiagnosticTypes,
} from "@healthai/database";

// Infrastructure (Server-Safe)
export * from "./infrastructure/shared-database-client";
export * from "./infrastructure/database-configuration-service";
export * from "./infrastructure/database-encryption-service";
export * from "./infrastructure/database-isolation-service";
export * from "./infrastructure/connection-monitor";

export type Appointment = ApplicationTypes.Appointment;
export type MedicalRecord = ApplicationTypes.MedicalRecord;
export type Patient = ApplicationTypes.Patient;
export type PrescriptionOrder = ApplicationTypes.PrescriptionOrder;
export type LabResult = ApplicationTypes.LabResult;
export type VitalSign = ApplicationTypes.VitalSign;
export type User = ApplicationTypes.User;
export type Tenant = ManagementTypes.Tenant; // Tenant is in Management now

// Diagnostic Types
export type DiagnosticAppointment = DiagnosticTypes.Appointment;
export type DiagnosticLabOrder = DiagnosticTypes.LabOrder;
export type DiagnosticLabResult = DiagnosticTypes.LabResult;
export type DiagnosticPatient = DiagnosticTypes.Patient;
