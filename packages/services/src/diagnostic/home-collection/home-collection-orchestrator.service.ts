import { DiagnosticTypes } from "@healthai/database";
import { HomeCollectionSlotService } from "./home-collection-slot.service";
import { HomeCollectionAppointmentService } from "./home-collection-appointment.service";
import { HomeCollectionRouteService } from "./home-collection-route.service";
import { HomeCollectionSampleService } from "./home-collection-sample.service";
import { HomeCollectionMetricsService } from "./home-collection-metrics.service";

// Re-export types for convenience
export type {
  HomeCollectionAvailability,
  HomeCollectionSlotCreateInput,
} from "./home-collection-slot.service";
export type {
  AppointmentWithDetails,
  AppointmentFilters,
} from "./home-collection-appointment.service";
export type {
  MetricsFilters,
  CollectionMetrics,
} from "./home-collection-metrics.service";

type HomeCollectionSlot = DiagnosticTypes.HomeCollectionSlot;

/**
 * HomeCollectionOrchestratorService
 *
 * Purpose: Facade service maintaining original HomeCollectionService API
 *
 * Responsibilities:
 * - Delegate to specialized services
 * - Maintain backward compatibility
 * - Preserve exact method signatures
 *
 * Architecture:
 * - All methods are simple facades that delegate to specialized services
 * - No business logic in orchestrator
 * - Preserves original API for zero breaking changes
 *
 * Follows ADR-001: Service Layer Pattern (Facade Pattern)
 */
export class HomeCollectionOrchestratorService {
  // ==========================================================================
  // SLOT MANAGEMENT (delegates to HomeCollectionSlotService)
  // ==========================================================================

  static async getAvailableSlots(
    tenantId: string,
    pincode: string,
    date: Date,
  ) {
    return HomeCollectionSlotService.getAvailableSlots(tenantId, pincode, date);
  }

  static async checkAvailability(
    tenantId: string,
    pincode: string,
    date: Date,
  ) {
    return HomeCollectionSlotService.checkAvailability(tenantId, pincode, date);
  }

  static async bookSlot(tenantId: string, slotId: string) {
    return HomeCollectionSlotService.bookSlot(tenantId, slotId);
  }

  static async releaseSlot(tenantId: string, slotId: string) {
    return HomeCollectionSlotService.releaseSlot(tenantId, slotId);
  }

  static async createSlots(
    tenantId: string,
    input: Parameters<typeof HomeCollectionSlotService.createSlots>[1],
  ) {
    return HomeCollectionSlotService.createSlots(tenantId, input);
  }

  static async findById(tenantId: string, slotId: string) {
    return HomeCollectionSlotService.findSlotById(tenantId, slotId);
  }

  static async findSlots(
    tenantId: string,
    filters: Parameters<typeof HomeCollectionSlotService.findSlots>[1],
  ) {
    return HomeCollectionSlotService.findSlots(tenantId, filters);
  }

  static async bulkGenerateSlots(
    tenantId: string,
    data: Parameters<typeof HomeCollectionSlotService.bulkGenerateSlots>[1],
  ) {
    return HomeCollectionSlotService.bulkGenerateSlots(tenantId, data);
  }

  static async findSlotById(tenantId: string, slotId: string) {
    return HomeCollectionSlotService.findSlotById(tenantId, slotId);
  }

  static async updateSlot(
    tenantId: string,
    slotId: string,
    updates: Parameters<typeof HomeCollectionSlotService.updateSlot>[2],
  ) {
    return HomeCollectionSlotService.updateSlot(tenantId, slotId, updates);
  }

  // ==========================================================================
  // APPOINTMENT MANAGEMENT (delegates to HomeCollectionAppointmentService)
  // ==========================================================================

  static async getAppointments(
    tenantId: string,
    filters: Parameters<
      typeof HomeCollectionAppointmentService.getAppointments
    >[1] = {},
  ) {
    return HomeCollectionAppointmentService.getAppointments(tenantId, filters);
  }

  static async getAppointmentForNotification(
    tenantId: string,
    appointmentIds: string[],
  ) {
    return HomeCollectionAppointmentService.getAppointmentForNotification(
      tenantId,
      appointmentIds,
    );
  }

  static async assignPhlebotomist(
    tenantId: string,
    appointmentIds: string[],
    phlebotomistId: string,
  ) {
    return HomeCollectionAppointmentService.assignPhlebotomist(
      tenantId,
      appointmentIds,
      phlebotomistId,
    );
  }

  static async updateCollectionStatus(
    tenantId: string,
    appointmentId: string,
    status: string,
    metadata?: Parameters<
      typeof HomeCollectionAppointmentService.updateCollectionStatus
    >[3],
  ) {
    return HomeCollectionAppointmentService.updateCollectionStatus(
      tenantId,
      appointmentId,
      status,
      metadata,
    );
  }

  static async getUserForNotification(tenantId: string, userId: string) {
    return HomeCollectionAppointmentService.getUserForNotification(
      tenantId,
      userId,
    );
  }

  // ==========================================================================
  // ROUTE MANAGEMENT (delegates to HomeCollectionRouteService)
  // ==========================================================================

  static async createRoute(
    tenantId: string,
    appointmentIds: string[],
    phlebotomistId: string,
  ) {
    return HomeCollectionRouteService.createRoute(
      tenantId,
      appointmentIds,
      phlebotomistId,
    );
  }

  // ==========================================================================
  // SAMPLE MANAGEMENT (delegates to HomeCollectionSampleService)
  // ==========================================================================

  static async submitSamples(tenantId: string, labOrderIds: string[]) {
    return HomeCollectionSampleService.submitSamples(tenantId, labOrderIds);
  }

  static async receiveSample(
    tenantId: string,
    barcodeNumber: string,
    receivedBy: string,
  ) {
    return HomeCollectionSampleService.receiveSample(
      tenantId,
      barcodeNumber,
      receivedBy,
    );
  }

  static async getPendingSamples(tenantId: string, phlebotomistId: string) {
    return HomeCollectionSampleService.getPendingSamples(
      tenantId,
      phlebotomistId,
    );
  }

  static async getSubmittedSamples(tenantId: string) {
    return HomeCollectionSampleService.getSubmittedSamples(tenantId);
  }

  // ==========================================================================
  // METRICS (delegates to HomeCollectionMetricsService)
  // ==========================================================================

  static async getMetrics(
    tenantId: string,
    filters: Parameters<typeof HomeCollectionMetricsService.getMetrics>[1],
  ) {
    return HomeCollectionMetricsService.getMetrics(tenantId, filters);
  }
}
