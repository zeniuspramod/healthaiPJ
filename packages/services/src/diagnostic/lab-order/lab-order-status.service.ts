/**
 * Lab Order Status Service
 *
 * Responsibility: Order status management
 *
 * Business Rules:
 * - Manages order lifecycle status transitions
 * - Records timestamps for each status change
 * - Updates commission ledger when results are released
 * - Syncs appointment status when results are released
 */

import { getDiagnosticTenantContext } from "@healthai/database";

/**
 * LabOrderStatusService
 *
 * Purpose: Handle lab order status management
 *
 * Responsibilities:
 * - Update order status
 * - Mark sample collection started/completed
 * - Mark processing started/completed
 * - Mark results verified/released
 */
export class LabOrderStatusService {
  /**
   * Update order status
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Lab order ID
   * @param status - New status
   * @returns Updated status confirmation
   *
   * Business Logic:
   * - Updates order status
   * - Generic status update method
   *
   * Validations:
   * - Order must exist
   * - Order must belong to tenant
   */
  static async updateOrderStatus(
    tenantId: string,
    orderId: string,
    status: "pending" | "collected" | "processing" | "completed" | "cancelled",
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const result = await db.labOrder.updateMany({
      where: { id: orderId, tenantId },
      data: { status },
    });

    if (result.count === 0) throw new Error("Order not found or access denied");

    return { id: orderId, status };
  }

  /**
   * Mark sample collection as started
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Lab order ID
   * @param userId - User ID starting collection
   * @returns Updated lab order
   *
   * Business Logic:
   * - Sets status to "collecting"
   * - Records sampleCollectionStartedAt timestamp
   */
  static async markSampleCollectionStarted(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.labOrder.update({
      where: { id: orderId, tenantId },
      data: {
        sampleCollectionStartedAt: new Date(),
        status: "collecting",
      },
    });
  }

  /**
   * Mark sample as collected
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Lab order ID
   * @param userId - User ID who collected sample
   * @returns Updated lab order
   *
   * Business Logic:
   * - Sets status to "collected"
   * - Records sampleCollectedAt timestamp
   */
  static async markSampleCollected(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.labOrder.update({
      where: { id: orderId, tenantId },
      data: {
        sampleCollectedAt: new Date(),
        status: "collected",
      },
    });
  }

  /**
   * Mark processing as started
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Lab order ID
   * @param userId - User ID starting processing
   * @returns Updated lab order
   *
   * Business Logic:
   * - Sets status to "processing"
   * - Records processingStartedAt timestamp
   */
  static async markProcessingStarted(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.labOrder.update({
      where: { id: orderId, tenantId },
      data: {
        processingStartedAt: new Date(),
        status: "processing",
      },
    });
  }

  /**
   * Mark processing as completed
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Lab order ID
   * @param userId - User ID completing processing
   * @returns Updated lab order
   *
   * Business Logic:
   * - Sets status to "completed"
   * - Records processingCompletedAt timestamp
   */
  static async markProcessingCompleted(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.labOrder.update({
      where: { id: orderId, tenantId },
      data: {
        processingCompletedAt: new Date(),
        status: "completed",
      },
    });
  }

  /**
   * Mark results as verified
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Lab order ID
   * @param userId - User ID verifying results
   * @returns Updated lab order
   *
   * Business Logic:
   * - Records resultsVerifiedAt timestamp
   * - Does not change status
   */
  static async markResultsVerified(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.labOrder.update({
      where: { id: orderId, tenantId },
      data: {
        resultsVerifiedAt: new Date(),
      },
    });
  }

  /**
   * Mark results as released to patient
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Lab order ID
   * @param userId - User ID releasing results
   * @returns Updated lab order
   *
   * Business Logic:
   * - Records resultsReleasedAt timestamp
   * - Updates commission ledger status from "pending" to "payable"
   * - Syncs appointment status if order is linked to appointment
   * - All operations wrapped in transaction
   *
   * Side Effects:
   * - Updates CommissionLedger status
   * - Syncs Appointment status via UnifiedAppointmentService
   */
  static async markResultsReleased(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.$transaction(async (tx) => {
      // Update lab order with results released timestamp
      const updatedOrder = await tx.labOrder.update({
        where: { id: orderId, tenantId },
        data: {
          resultsReleasedAt: new Date(),
        },
      });

      // Update commission ledger status from "pending" to "payable"
      await tx.commissionLedger.updateMany({
        where: {
          tenantId,
          orderId,
          status: "pending",
        },
        data: {
          status: "payable", // Results released, commission now payable
        },
      });

      // Sync appointment status if this order is linked to an appointment
      // Find appointment by serviceId (which links to this lab order)
      const appointment = await tx.appointment.findFirst({
        where: {
          tenantId,
          serviceId: orderId,
          serviceType: "lab",
        },
        select: {
          id: true,
        },
      });

      if (appointment) {
        const {
          UnifiedAppointmentOrchestratorService: UnifiedAppointmentService,
        } =
          await import("../unified-appointment/unified-appointment-orchestrator.service");
        await UnifiedAppointmentService.syncAppointmentStatusFromOrder(
          tenantId,
          appointment.id,
          "released",
          "lab",
        );
      }

      return updatedOrder;
    });
  }
}
