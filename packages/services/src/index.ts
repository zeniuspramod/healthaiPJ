export * from "./patient-service";
export * from "./appointment-service";
export * from "./utils/mrn-generator";
export * from "./utils/diagnostic-mrn-generator";
export * from "./auth-service";
export * from "./medical-record-service";
export * from "./token-service";
export * from "./rate-list-service";
export * from "./patient-comms-service";

// Appointment Scheduling Enhancement Services
export * from "./schedule-service";
export * from "./slot-generation-service";
export * from "./booking-service";
export * from "./payment-service";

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
export * from "./platform/audit-service";
export * from "./platform/tenant-hierarchy-service";
export * from "./platform/tenant-notification-service";
export * from "./platform/appointment-notification-service";
export * from "./platform/subdomain-service";
export * from "./platform/tenant-diagnostic-service";
export * from "./platform/cleanup-orchestration-service";

// Administrator Services (Refactored)
// Export orchestrator with original name (zero breaking changes)
export { AdministratorOrchestratorService as AdministratorProvisioningService } from "./platform/administrator/administrator-orchestrator.service";

// Also export specialized services for direct access
export { AdministratorCreationService } from "./platform/administrator/administrator-creation.service";
export { AdministratorLifecycleService } from "./platform/administrator/administrator-lifecycle.service";
export { AdministratorQueryService } from "./platform/administrator/administrator-query.service";
export { AdministratorNotificationService } from "./platform/administrator/administrator-notification.service";
export { AdministratorOperationLogger } from "./platform/administrator/administrator-logger";

// Export specific types and utilities (avoid conflicts with tenant services)
export type {
  CreateAdministratorDto,
  AdministratorResult,
  Administrator,
  AdministratorDetails,
  AdministratorFilters,
} from "./platform/administrator/administrator-types";
export {
  determineTargetDatabase as determineAdministratorTargetDatabase,
  getUserFromDatabase as getAdministratorFromDatabase,
  updateUserInDatabase as updateAdministratorInDatabase,
  deleteUserFromDatabase as deleteAdministratorFromDatabase,
  listUsersFromDatabase as listAdministratorsFromDatabase,
} from "./platform/administrator/administrator-utils";

// Tenant Services (Refactored)
// Export orchestrator with original name (zero breaking changes)
export { TenantOrchestratorService as TenantService } from "./platform/tenant/tenant-orchestrator.service";

// Also export specialized services for direct access
export { TenantCreationService } from "./platform/tenant/tenant-creation.service";
export { TenantProvisioningService } from "./platform/tenant/tenant-provisioning.service";
export { TenantConfigService as TenantConfigSeedService } from "./platform/tenant/tenant-config.service";
export { TenantSubscriptionService } from "./platform/tenant/tenant-subscription.service";
export { TenantQueryService } from "./platform/tenant/tenant-query.service";
export { TenantModificationService } from "./platform/tenant/tenant-modification.service";
export { TenantOperationLogger } from "./platform/tenant/tenant-logger";

// Export specific types (avoid conflicts with administrator services)
export type {
  CreateTenantData,
  TenantWithDetails,
  TenantFilters,
  AdminData,
  TenantProperties,
  ProvisioningResult,
  TenantDatabaseConfig,
  SchemaType,
} from "./platform/tenant/tenant-types";

// Diagnostic Services
export * from "./diagnostic/inventory/equipment-service";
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
// Export orchestrator with original name (zero breaking changes)
export { LabOrderOrchestratorService as LabOrderService } from "./diagnostic/lab-order/lab-order-orchestrator.service";

// Also export specialized services for direct access
export { LabOrderCreationService } from "./diagnostic/lab-order/lab-order-creation.service";
export { LabOrderQueryService } from "./diagnostic/lab-order/lab-order-query.service";
export { LabOrderStatusService } from "./diagnostic/lab-order/lab-order-status.service";
export { LabOrderSampleService } from "./diagnostic/lab-order/lab-order-sample.service";
export { LabOrderModificationService } from "./diagnostic/lab-order/lab-order-modification.service";

export * from "./diagnostic/lab-testing/lab-test-service";

// Export orchestrator with original name (zero breaking changes)
export { ImagingOrderOrchestratorService as ImagingOrderService } from "./diagnostic/imaging-order/imaging-order-orchestrator.service";

// Also export specialized services for direct access
export { ImagingOrderCreationService } from "./diagnostic/imaging-order/imaging-order-creation.service";
export { ImagingOrderQueryService } from "./diagnostic/imaging-order/imaging-order-query.service";
export { ImagingOrderStatusService } from "./diagnostic/imaging-order/imaging-order-status.service";
export { ImagingOrderReportService } from "./diagnostic/imaging-order/imaging-order-report.service";
export { ImagingOrderVerificationService } from "./diagnostic/imaging-order/imaging-order-verification.service";
export { ImagingOrderModificationService } from "./diagnostic/imaging-order/imaging-order-modification.service";

export * from "./diagnostic/lab-testing/imaging-service-service";
export { DiagnosticPatientService } from "./diagnostic/core/diagnostic-patient-service";
export { ReferringProviderService } from "./diagnostic/marketing/referring-provider-service";
export { StateService } from "./diagnostic/config/state-service";
export { CommissionService } from "./diagnostic/financial/commission-service";
export { TestParameterService } from "./diagnostic/lab-testing/test-parameter-service";
export * from "./diagnostic/results/result-delivery-service";
export * from "./diagnostic/financial/package-service";
export * from "./diagnostic/financial/discount-service";
export { PaymentService } from "./diagnostic/financial/payment-service";
export { ResultService } from "./diagnostic/results/result-service";
export { NotificationService } from "./diagnostic/communication/notification-service";
export { QueueService } from "./diagnostic/core/queue-service";

// Export orchestrator with original name (zero breaking changes)
export { UserScheduleService } from "./diagnostic/user-schedule/user-schedule-orchestrator.service";

// Also export specialized services for direct access
export { UserScheduleValidationService } from "./diagnostic/user-schedule/user-schedule-validation.service";
export { UserScheduleCreationService } from "./diagnostic/user-schedule/user-schedule-creation.service";
export { UserScheduleQueryService } from "./diagnostic/user-schedule/user-schedule-query.service";
export { UserScheduleModificationService } from "./diagnostic/user-schedule/user-schedule-modification.service";

export { HolidayService } from "./diagnostic/config/holiday-service";
export { ScheduleService } from "./diagnostic/core/schedule-service";
// Server-only exports (safe for Next.js API routes, but NOT for client components)
// Note: queue-processor uses BullMQ and must stay commented out
export { MessageQueueService } from "./diagnostic/communication/message-queue-service";
export { ReminderService } from "./diagnostic/communication/reminder-service";
// export * from './diagnostic/core/queue-processor' // Keep commented - uses BullMQ
export { CampaignService } from "./diagnostic/marketing/campaign-service";
export { LeadService } from "./diagnostic/marketing/lead-service";
export { EquipmentService } from "./diagnostic/inventory/equipment-service";
export type {
  CreateEquipmentData,
  EquipmentFilters,
} from "./diagnostic/inventory/equipment-service";
export { InventoryService } from "./diagnostic/inventory/inventory-service";
export type {
  CreateInventoryItemData,
  StockMovementData,
  CreateBatchData,
  InventoryFilters,
} from "./diagnostic/inventory/inventory-service";
export { VendorService } from "./diagnostic/inventory/vendor-service";
export type { CreateVendorData } from "./diagnostic/inventory/vendor-service";
export { PurchaseOrderService } from "./diagnostic/inventory/purchase-order-service";
export { WhatsAppBotService } from "./diagnostic/communication/whatsapp-bot-service";
export { WhatsAppTemplateService } from "./diagnostic/communication/whatsapp-template-service";
export { SeedService } from "./diagnostic/config/seed-service";

// Export orchestrator with original name (zero breaking changes)
export { CapacityService } from "./diagnostic/capacity/capacity-orchestrator.service";

// Also export specialized services for direct access
export { CapacityValidationService } from "./diagnostic/capacity/capacity-validation.service";
export { CapacityBlockService } from "./diagnostic/capacity/capacity-block.service";
export { CapacityReservationService } from "./diagnostic/capacity/capacity-reservation.service";
export { CapacityGenerationService } from "./diagnostic/capacity/capacity-generation.service";
export { CapacityBreakService } from "./diagnostic/capacity/capacity-break.service";

// Export types
export type {
  CreateCapacityBlockInput,
  UpdateCapacityBlockInput,
  CapacityBlockFilters,
  PaginatedCapacityBlocks,
  SmartBulkCapacityInput,
  SmartBulkCapacityResult,
  CreateBreaksInput,
  CreateBreaksResult,
  CapacityAvailability,
} from "./diagnostic/capacity/capacity-utils";

// Export orchestrator with original name (zero breaking changes)
export { HomeCollectionOrchestratorService as HomeCollectionService } from "./diagnostic/home-collection/home-collection-orchestrator.service";

// Also export specialized services for direct access
export { HomeCollectionSlotService } from "./diagnostic/home-collection/home-collection-slot.service";
export { HomeCollectionAppointmentService } from "./diagnostic/home-collection/home-collection-appointment.service";
export { HomeCollectionRouteService } from "./diagnostic/home-collection/home-collection-route.service";
export { HomeCollectionSampleService } from "./diagnostic/home-collection/home-collection-sample.service";
export { HomeCollectionMetricsService } from "./diagnostic/home-collection/home-collection-metrics.service";

// Export types
export type {
  HomeCollectionAvailability,
  HomeCollectionSlotCreateInput,
  AppointmentWithDetails,
  AppointmentFilters,
  MetricsFilters,
  CollectionMetrics,
} from "./diagnostic/home-collection/home-collection-orchestrator.service";

// Export orchestrator with original name (zero breaking changes)
export { UnifiedAppointmentOrchestratorService as UnifiedAppointmentService } from "./diagnostic/unified-appointment/unified-appointment-orchestrator.service";

// Also export specialized services for direct access
export { UnifiedAppointmentCreationService } from "./diagnostic/unified-appointment/unified-appointment-creation.service";
export { UnifiedAppointmentSchedulingService } from "./diagnostic/unified-appointment/unified-appointment-scheduling.service";
export { UnifiedAppointmentLifecycleService } from "./diagnostic/unified-appointment/unified-appointment-lifecycle.service";
export { UnifiedAppointmentQueryService } from "./diagnostic/unified-appointment/unified-appointment-query.service";
export { UnifiedAppointmentCheckInService } from "./diagnostic/unified-appointment/unified-appointment-checkin.service";
export { UnifiedAppointmentSyncService } from "./diagnostic/unified-appointment/unified-appointment-sync.service";
export { UnifiedAppointmentPaymentService } from "./diagnostic/unified-appointment/unified-appointment-payment.service";
export { DashboardService } from "./diagnostic/results/dashboard-service";
export type {
  DashboardStats,
  AnalyticsMetrics,
  AppointmentStats,
  LabOrderStats,
  RevenueStats,
  CommissionStats,
} from "./diagnostic/results/dashboard-service";
export { DiagnosticAnalyticsService } from "./diagnostic/results/diagnostic-analytics-service";
export type {
  AnalyticsFilters,
  AnalyticsResponse,
} from "./diagnostic/results/diagnostic-analytics-service";
export { AIAgentAnalyticsService } from "./diagnostic/results/aiagent-analytics-service";
export type {
  AIAgentAnalyticsFilters,
  AIAgentAnalytics,
  OverviewMetrics,
  ChannelMetrics,
  SentimentMetrics,
  AgentPerformanceMetrics,
  AgentPerformanceDetail,
  HandoffMetrics,
} from "./diagnostic/results/aiagent-analytics-service";
export { DiagnosticConfigService } from "./diagnostic/config/diagnostic-config-service";
export type {
  ConfigResponse,
  UpdateConfigInput,
} from "./diagnostic/config/diagnostic-config-service";

// Branding Services
export { BrandingQueryService } from "./diagnostic/branding/branding-query.service";
export type { BrandingConfig } from "./diagnostic/branding/branding-query.service";
export { BrandingUpdateService } from "./diagnostic/branding/branding-update.service";
export type { UpdateBrandingInput } from "./diagnostic/branding/branding-update.service";
export { BrandingLogoService } from "./diagnostic/branding/branding-logo.service";
export type { LogoUploadResult } from "./diagnostic/branding/branding-logo.service";
export { DiagnosticIntegrationService } from "./diagnostic/config/diagnostic-integration-service";
export type {
  IntegrationFilters,
  GetIntegrationsResponse,
  AvailableIntegration,
  ConfigField,
  CreateIntegrationInput,
} from "./diagnostic/config/diagnostic-integration-service";
export { DiagnosticServiceableAreaService } from "./diagnostic/config/diagnostic-serviceable-area-service";
export type {
  ServiceableAreaFilters,
  ServiceableAreaFromSchema,
  CreateServiceableAreaInput,
  UpdateServiceableAreaInput,
} from "./diagnostic/config/diagnostic-serviceable-area-service";
export { TestCatalogService } from "./diagnostic/lab-testing/test-catalog-service";
export type {
  TestCatalogItem,
  TestCatalogFilters,
} from "./diagnostic/lab-testing/test-catalog-service";
export { SampleConsolidationService } from "./diagnostic/lab-testing/sample-consolidation-service";
export type { TestForConsolidation } from "./diagnostic/lab-testing/sample-consolidation-service";
export * from "./diagnostic/lab-testing/sample-types";
export * from "./diagnostic/lab-testing/sample-validation";

// Utils
export * from "./utils/calendar";

// API Clients
export * from "./api-clients/super-admin-api-client";

// Infrastructure (Server-Safe)
export * from "./infrastructure/shared-database-client";
export * from "./infrastructure/database-configuration-service";
export * from "./infrastructure/database-encryption-service";
export * from "./infrastructure/database-isolation-service";
export * from "./infrastructure/connection-monitor";

// Re-export types from Database (Application Schema)
import {
  ApplicationTypes,
  ManagementTypes,
  DiagnosticTypes,
} from "@healthai/database";

// Application Types
export type Appointment = ApplicationTypes.Appointment;
export type MedicalRecord = ApplicationTypes.MedicalRecord;
export type Patient = ApplicationTypes.Patient;
export type PrescriptionOrder = ApplicationTypes.PrescriptionOrder;
export type LabResult = ApplicationTypes.LabResult;
export type VitalSign = ApplicationTypes.VitalSign;
export type User = ApplicationTypes.User;

// Management Types
export type Tenant = ManagementTypes.Tenant;

// Diagnostic Types
export type DiagnosticAppointment = DiagnosticTypes.Appointment;
export type DiagnosticLabOrder = DiagnosticTypes.LabOrder;
export type DiagnosticLabResult = DiagnosticTypes.LabResult;
export type DiagnosticPatient = DiagnosticTypes.Patient;

// Hospital Services - DEPRECATED: Moved to apps/hospital/services/
// Use local imports in the hospital app instead of @healthai/services
// export * from "./hospital/user-preferences";
