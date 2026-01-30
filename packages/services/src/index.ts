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
// Export orchestrator with original name (zero breaking changes)
export { LabOrderOrchestratorService as LabOrderService } from "./diagnostic/lab-order/lab-order-orchestrator.service";

// Also export specialized services for direct access
export { LabOrderCreationService } from "./diagnostic/lab-order/lab-order-creation.service";
export { LabOrderQueryService } from "./diagnostic/lab-order/lab-order-query.service";
export { LabOrderStatusService } from "./diagnostic/lab-order/lab-order-status.service";
export { LabOrderSampleService } from "./diagnostic/lab-order/lab-order-sample.service";
export { LabOrderModificationService } from "./diagnostic/lab-order/lab-order-modification.service";

export * from "./diagnostic/lab-test-service";

// Export orchestrator with original name (zero breaking changes)
export { ImagingOrderOrchestratorService as ImagingOrderService } from "./diagnostic/imaging-order/imaging-order-orchestrator.service";

// Also export specialized services for direct access
export { ImagingOrderCreationService } from "./diagnostic/imaging-order/imaging-order-creation.service";
export { ImagingOrderQueryService } from "./diagnostic/imaging-order/imaging-order-query.service";
export { ImagingOrderStatusService } from "./diagnostic/imaging-order/imaging-order-status.service";
export { ImagingOrderReportService } from "./diagnostic/imaging-order/imaging-order-report.service";
export { ImagingOrderVerificationService } from "./diagnostic/imaging-order/imaging-order-verification.service";
export { ImagingOrderModificationService } from "./diagnostic/imaging-order/imaging-order-modification.service";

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
export { QueueService } from "./diagnostic/queue-service";

// Export orchestrator with original name (zero breaking changes)
export { UserScheduleService } from "./diagnostic/user-schedule/user-schedule-orchestrator.service";

// Also export specialized services for direct access
export { UserScheduleValidationService } from "./diagnostic/user-schedule/user-schedule-validation.service";
export { UserScheduleCreationService } from "./diagnostic/user-schedule/user-schedule-creation.service";
export { UserScheduleQueryService } from "./diagnostic/user-schedule/user-schedule-query.service";
export { UserScheduleModificationService } from "./diagnostic/user-schedule/user-schedule-modification.service";

export { HolidayService } from "./diagnostic/holiday-service";
export { ScheduleService } from "./diagnostic/schedule-service";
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
export { SampleConsolidationService } from "./diagnostic/sample-consolidation-service";
export type { TestForConsolidation } from "./diagnostic/sample-consolidation-service";
export * from "./diagnostic/sample-types";
export * from "./diagnostic/sample-validation";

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
