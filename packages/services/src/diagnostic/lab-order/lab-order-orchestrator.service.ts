/**
 * Lab Order Orchestrator Service
 *
 * Facade maintaining original API while delegating to specialized services
 * Follows ADR-001: Service Layer Pattern
 *
 * Purpose: Zero breaking changes - all existing code continues to work
 */

import { LabOrderCreationService } from "./lab-order-creation.service";
import { LabOrderQueryService } from "./lab-order-query.service";
import { LabOrderStatusService } from "./lab-order-status.service";
import { LabOrderSampleService } from "./lab-order-sample.service";
import { LabOrderModificationService } from "./lab-order-modification.service";

type LabOrderCreateData = {
  patientId: string;
  sourceType: "walk_in" | "home_collection" | "hospital_referral" | "corporate";
  collectionMode: "walk_in" | "home_collection";
  items: Array<{
    itemType: "test" | "package";
    testId?: string;
    packageId?: string;
    name: string;
    price: number;
  }>;
  referringProviderId?: string;
  collectionAddress?: string;
  collectionDate?: Date;
  collectionTimeSlot?: string;
  checkedInAt?: Date;
  queueJoinedAt?: Date;
};

/**
 * LabOrderOrchestratorService
 *
 * Orchestrator service for lab order operations
 * Maintains original API while delegating to specialized services
 */
export class LabOrderOrchestratorService {
  // ==========================================================================
  // ORDER CREATION METHODS
  // ==========================================================================

  static async createEmptyOrder(
    tenantId: string,
    data: {
      patientId: string;
      sourceType:
        | "walk_in"
        | "home_collection"
        | "hospital_referral"
        | "corporate";
      collectionMode: "walk_in" | "home_collection";
      checkedInAt?: Date;
    },
  ) {
    return LabOrderCreationService.createEmptyOrder(tenantId, data);
  }

  static async createOrder(tenantId: string, data: LabOrderCreateData) {
    return LabOrderCreationService.createOrder(tenantId, data);
  }

  static async generateBarcode(orderId: string) {
    return LabOrderCreationService.generateBarcodeForOrder(orderId);
  }

  // ==========================================================================
  // QUERY METHODS
  // ==========================================================================

  static async getLabOrders(
    tenantId: string,
    filters?: {
      status?: string;
      search?: string;
      date?: string;
    },
  ) {
    return LabOrderQueryService.getLabOrders(tenantId, filters);
  }

  static async getLabOrderById(tenantId: string, orderId: string) {
    return LabOrderQueryService.getLabOrderById(tenantId, orderId);
  }

  static async getOrdersByPatient(tenantId: string, patientId: string) {
    return LabOrderQueryService.getOrdersByPatient(tenantId, patientId);
  }

  static async getMostRecentOrderForPatient(
    tenantId: string,
    patientId: string,
    withinSeconds?: number,
  ) {
    return LabOrderQueryService.getMostRecentOrderForPatient(
      tenantId,
      patientId,
      withinSeconds,
    );
  }

  /**
   * Get order by ID (legacy method - use getLabOrderById instead)
   * @deprecated Use getLabOrderById for consistency
   */
  static async getOrderById(tenantId: string, orderId: string) {
    return LabOrderQueryService.getLabOrderById(tenantId, orderId);
  }

  // ==========================================================================
  // STATUS MANAGEMENT METHODS
  // ==========================================================================

  static async updateOrderStatus(
    tenantId: string,
    orderId: string,
    status: "pending" | "collected" | "processing" | "completed" | "cancelled",
  ) {
    return LabOrderStatusService.updateOrderStatus(tenantId, orderId, status);
  }

  static async markSampleCollectionStarted(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    return LabOrderStatusService.markSampleCollectionStarted(
      tenantId,
      orderId,
      userId,
    );
  }

  static async markSampleCollected(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    return LabOrderStatusService.markSampleCollected(tenantId, orderId, userId);
  }

  static async markProcessingStarted(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    return LabOrderStatusService.markProcessingStarted(
      tenantId,
      orderId,
      userId,
    );
  }

  static async markProcessingCompleted(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    return LabOrderStatusService.markProcessingCompleted(
      tenantId,
      orderId,
      userId,
    );
  }

  static async markResultsVerified(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    return LabOrderStatusService.markResultsVerified(tenantId, orderId, userId);
  }

  static async markResultsReleased(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    return LabOrderStatusService.markResultsReleased(tenantId, orderId, userId);
  }

  // ==========================================================================
  // SAMPLE COLLECTION METHODS
  // ==========================================================================

  static async collectSample(
    tenantId: string,
    orderId: string,
    userId: string,
    data: {
      sampleType: string;
      containerType?: string;
      notes?: string;
    },
  ) {
    return LabOrderSampleService.collectSample(tenantId, orderId, userId, data);
  }

  static async collectSamples(
    tenantId: string,
    orderId: string,
    userId: string,
    samples: Array<{
      barcode: string;
      sampleType: string;
      containerType: string;
      testIds: string[];
      priority?: "STAT" | "URGENT" | "ROUTINE";
      fastingStatus?: "fasted" | "not_fasted" | "not_required";
      rejectionReason?: string;
      actualVolume?: string;
      collectionSite?: string;
      notes?: string;
    }>,
  ) {
    return LabOrderSampleService.collectSamples(
      tenantId,
      orderId,
      userId,
      samples,
    );
  }

  static async saveCollectionProgress(
    tenantId: string,
    orderId: string,
    samples: Array<{
      sampleId: string;
      collected: boolean;
      scannedBarcode: string | null;
      fastingStatus: "fasted" | "not-fasted" | null;
    }>,
  ) {
    return LabOrderSampleService.saveCollectionProgress(
      tenantId,
      orderId,
      samples,
    );
  }

  static async updateSampleStatus(
    tenantId: string,
    sampleId: string,
    status: "collected" | "received" | "rejected" | "processed",
    metadata?: {
      collectedBy?: string;
      receivedBy?: string;
      processedBy?: string;
      rejectionReason?: string;
      temperature?: number;
    },
  ) {
    return LabOrderSampleService.updateSampleStatus(
      tenantId,
      sampleId,
      status,
      metadata,
    );
  }

  // ==========================================================================
  // ORDER MODIFICATION METHODS
  // ==========================================================================

  static async updateLabOrderTests(
    tenantId: string,
    orderId: string,
    tests: Array<{
      testId: string;
      name: string;
      price: number;
    }>,
  ) {
    return LabOrderModificationService.updateLabOrderTests(
      tenantId,
      orderId,
      tests,
    );
  }

  static async cancelLabOrder(tenantId: string, orderId: string) {
    return LabOrderModificationService.cancelLabOrder(tenantId, orderId);
  }

  static async deleteLabOrder(
    tenantId: string,
    orderId: string,
  ): Promise<{ success: boolean; message: string }> {
    return LabOrderModificationService.deleteLabOrder(tenantId, orderId);
  }
}
