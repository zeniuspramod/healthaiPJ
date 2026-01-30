/**
 * Imaging Order Modification Service
 *
 * Responsibility: Order updates and deletion
 *
 * Business Rules:
 * - Cancellation: Soft delete, preserves data for audit trail
 * - Cannot cancel completed orders with reports
 * - Deletion: Hard delete, only for scheduled orders
 * - Updates payment records on cancellation
 * - Deletes related records in correct order (foreign keys)
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { getDiagnosticTenantContext } from "@healthai/database";

/**
 * ImagingOrderModificationService
 *
 * Handles cancellation and deletion of imaging orders
 */
export class ImagingOrderModificationService {
  /**
   * Cancel an imaging order (soft delete)
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Imaging order ID
   * @returns Cancelled imaging order
   *
   * Business Logic:
   * - Sets order status to "cancelled"
   * - Updates associated payment records to "REFUNDED" status
   * - Preserves all order data for audit trail
   * - Uses transaction to ensure atomicity
   *
   * Validations:
   * - Order must exist and belong to tenant
   * - Cannot cancel orders that are already completed with reports
   *
   * Side Effects:
   * - Updates imaging order status to "cancelled"
   * - Updates payment records to "REFUNDED" status
   * - All changes performed in transaction
   */
  static async cancelImagingOrder(tenantId: string, orderId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.$transaction(async (tx) => {
      // Verify order exists and belongs to tenant
      const order = await tx.imagingOrder.findFirst({
        where: { id: orderId, tenantId },
      });

      if (!order) {
        throw new Error("Imaging order not found");
      }

      // Business rule: Cannot cancel completed orders with reports
      if (order.status === "completed" && order.reportedAt) {
        throw new Error("Cannot cancel completed orders with uploaded reports");
      }

      // Update order status to cancelled
      const cancelledOrder = await tx.imagingOrder.update({
        where: { id: orderId, tenantId },
        data: {
          status: "cancelled",
          updatedAt: new Date(),
        },
        include: {
          patient: true,
          items: true,
          referringProvider: true,
        },
      });

      // Update associated payment records to cancelled
      await tx.payment.updateMany({
        where: {
          orderId: orderId,
          tenantId: tenantId,
        },
        data: {
          paymentStatus: "REFUNDED",
          updatedAt: new Date(),
        },
      });

      return cancelledOrder;
    });
  }

  /**
   * Permanently delete an imaging order (hard delete)
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Imaging order ID
   * @returns Success message
   *
   * Business Logic:
   * - Only allows deletion of orders with status "scheduled" or "pending"
   * - Permanently removes order and all related records
   * - Uses transaction to ensure atomicity
   * - Deletes in correct order to respect foreign key constraints
   *
   * Validations:
   * - Order must exist and belong to tenant
   * - Order status must be "scheduled" (not started yet)
   * - Cannot delete in-progress or completed orders
   *
   * Side Effects:
   * - Deletes payment records (where orderId matches)
   * - Deletes imaging order history records
   * - Deletes imaging order item records
   * - Deletes imaging order record
   * - All deletions performed in transaction
   */
  static async deleteImagingOrder(tenantId: string, orderId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.$transaction(async (tx) => {
      // Verify order exists and belongs to tenant
      const order = await tx.imagingOrder.findFirst({
        where: { id: orderId, tenantId },
      });

      if (!order) {
        throw new Error("Imaging order not found");
      }

      // Business rule: Can only delete scheduled orders
      if (order.status !== "scheduled") {
        throw new Error(
          "Can only delete scheduled orders. Use cancel for other statuses.",
        );
      }

      // Delete related records in correct order (respecting foreign keys)

      // 1. Delete payment records
      await tx.payment.deleteMany({
        where: {
          orderId: orderId,
          tenantId: tenantId,
        },
      });

      // 2. Delete imaging order history
      await tx.imagingOrderHistory.deleteMany({
        where: {
          orderId: orderId,
        },
      });

      // 3. Delete imaging order items
      await tx.imagingOrderItem.deleteMany({
        where: {
          imagingOrderId: orderId,
        },
      });

      // 4. Delete the imaging order itself
      await tx.imagingOrder.delete({
        where: {
          id: orderId,
          tenantId: tenantId,
        },
      });

      return {
        success: true,
        message: "Imaging order deleted successfully",
      };
    });
  }
}
