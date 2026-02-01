/**
 * Imaging Order Orchestrator Service
 *
 * Facade maintaining original API while delegating to specialized services
 * Follows ADR-001: Service Layer Pattern
 *
 * Purpose: Zero breaking changes - all existing code continues to work
 */

import { ImagingOrderCreationService } from "./imaging-order-creation.service";
import { ImagingOrderQueryService } from "./imaging-order-query.service";
import { ImagingOrderStatusService } from "./imaging-order-status.service";
import { ImagingOrderReportService } from "./imaging-order-report.service";
import { ImagingOrderVerificationService } from "./imaging-order-verification.service";
import { ImagingOrderModificationService } from "./imaging-order-modification.service";

type ImagingOrderCreateData = {
  patientId: string;
  referringProviderId?: string;
  clinicalIndication?: string;
  items: Array<{
    serviceId: string;
    serviceName: string;
    category: string;
    price: number;
  }>;
  // Workflow timestamps
  checkedInAt?: Date;
  queueJoinedAt?: Date;
};

/**
 * ImagingOrderOrchestratorService
 *
 * Orchestrator service for imaging order operations
 * Maintains original API while delegating to specialized services
 */
export class ImagingOrderOrchestratorService {
  // ==========================================================================
  // ORDER CREATION METHODS
  // ==========================================================================

  static async createOrder(tenantId: string, data: ImagingOrderCreateData) {
    return ImagingOrderCreationService.createOrder(tenantId, data);
  }

  static async createImagingOrder(
    tenantId: string,
    data: ImagingOrderCreateData,
  ) {
    return ImagingOrderCreationService.createImagingOrder(tenantId, data);
  }

  // ==========================================================================
  // QUERY METHODS
  // ==========================================================================

  static async getImagingOrders(
    tenantId: string,
    options?: {
      status?: string | string[];
      patientId?: string;
      dateFrom?: Date;
      dateTo?: Date;
      search?: string;
      skip?: number;
      take?: number;
      orderBy?: "createdAt" | "priority";
    },
  ) {
    return ImagingOrderQueryService.getImagingOrders(tenantId, options);
  }

  static async getImagingOrderById(tenantId: string, orderId: string) {
    return ImagingOrderQueryService.getImagingOrderById(tenantId, orderId);
  }

  /**
   * Get order by ID (legacy method - use getImagingOrderById instead)
   * @deprecated Use getImagingOrderById for consistency
   */
  static async getOrderById(tenantId: string, orderId: string) {
    return ImagingOrderQueryService.getOrderById(tenantId, orderId);
  }

  static async getOrdersByPatient(tenantId: string, patientId: string) {
    return ImagingOrderQueryService.getOrdersByPatient(tenantId, patientId);
  }

  static async getOrdersByStatus(
    tenantId: string,
    status: "scheduled" | "in_progress" | "completed" | "cancelled",
  ) {
    return ImagingOrderQueryService.getOrdersByStatus(tenantId, status);
  }

  static async getActiveQueue(tenantId: string) {
    return ImagingOrderQueryService.getActiveQueue(tenantId);
  }

  static async getOrderWithDetails(tenantId: string, orderId: string) {
    return ImagingOrderQueryService.getOrderWithDetails(tenantId, orderId);
  }

  static async getReleasedImagingReports(
    tenantId: string,
    filters: {
      startDate?: Date;
      endDate?: Date;
      search?: string;
      page: number;
      pageSize: number;
    },
  ) {
    return ImagingOrderQueryService.getReleasedImagingReports(
      tenantId,
      filters,
    );
  }

  // ==========================================================================
  // STATUS MANAGEMENT METHODS
  // ==========================================================================

  static async updateOrderStatus(
    tenantId: string,
    orderId: string,
    status: "scheduled" | "in_progress" | "completed" | "cancelled",
  ) {
    return ImagingOrderStatusService.updateOrderStatus(
      tenantId,
      orderId,
      status,
    );
  }

  static async markImagingStarted(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    return ImagingOrderStatusService.markImagingStarted(
      tenantId,
      orderId,
      userId,
    );
  }

  static async markImagingCompleted(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    return ImagingOrderStatusService.markImagingCompleted(
      tenantId,
      orderId,
      userId,
    );
  }

  static async markReportStarted(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    return ImagingOrderStatusService.markReportStarted(
      tenantId,
      orderId,
      userId,
    );
  }

  // ==========================================================================
  // REPORT MANAGEMENT METHODS
  // ==========================================================================

  static async uploadReport(
    tenantId: string,
    orderId: string,
    data: {
      findings: string;
      impression: string;
      radiologistId: string;
      imageUrls?: string[];
      dicomUrl?: string;
    },
  ) {
    return ImagingOrderReportService.uploadReport(tenantId, orderId, data);
  }

  static async updateImagingOrder(
    tenantId: string,
    orderId: string,
    data: {
      status?: string;
      findings?: string;
      impression?: string;
      imageUrls?: string[];
      reportedAt?: Date;
      radiologistId?: string;
    },
  ) {
    return ImagingOrderReportService.updateImagingOrder(
      tenantId,
      orderId,
      data,
    );
  }

  // ==========================================================================
  // VERIFICATION WORKFLOW METHODS
  // ==========================================================================

  static async getVerificationQueue(tenantId: string) {
    return ImagingOrderVerificationService.getVerificationQueue(tenantId);
  }

  static async verifyReport(
    tenantId: string,
    orderId: string,
    verifiedBy: string,
  ) {
    return ImagingOrderVerificationService.verifyReport(
      tenantId,
      orderId,
      verifiedBy,
    );
  }

  static async rejectReport(
    tenantId: string,
    orderId: string,
    reason: string,
    rejectedBy: string,
  ) {
    return ImagingOrderVerificationService.rejectReport(
      tenantId,
      orderId,
      reason,
      rejectedBy,
    );
  }

  static async releaseReport(
    tenantId: string,
    orderId: string,
    deliveryMode: string = "portal",
  ) {
    return ImagingOrderVerificationService.releaseReport(
      tenantId,
      orderId,
      deliveryMode,
    );
  }

  static async getOrderHistory(tenantId: string, orderId: string) {
    return ImagingOrderVerificationService.getOrderHistory(tenantId, orderId);
  }

  static async resendImagingReport(
    tenantId: string,
    orderId: string,
    deliveryModes: string[],
  ) {
    return ImagingOrderVerificationService.resendImagingReport(
      tenantId,
      orderId,
      deliveryModes,
    );
  }

  // ==========================================================================
  // ORDER MODIFICATION METHODS
  // ==========================================================================

  static async cancelImagingOrder(tenantId: string, orderId: string) {
    return ImagingOrderModificationService.cancelImagingOrder(
      tenantId,
      orderId,
    );
  }

  static async deleteImagingOrder(tenantId: string, orderId: string) {
    return ImagingOrderModificationService.deleteImagingOrder(
      tenantId,
      orderId,
    );
  }
}
