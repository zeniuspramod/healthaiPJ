/**
 * Imaging Order Status Service
 *
 * Responsibility: Order status management
 *
 * Business Rules:
 * - Validates tenant ownership before status updates
 * - Sets workflow timestamps based on status transitions
 * - Supports status: scheduled, in_progress, completed, cancelled
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { getDiagnosticTenantContext } from "@healthai/database";

/**
 * ImagingOrderStatusService
 *
 * Handles status transitions for imaging orders
 */
export class ImagingOrderStatusService {
  /**
   * Update imaging order status
   */
  static async updateOrderStatus(
    tenantId: string,
    orderId: string,
    status: "scheduled" | "in_progress" | "completed" | "cancelled",
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const result = await db.imagingOrder.updateMany({
      where: { id: orderId, tenantId },
      data: { status },
    });

    if (result.count === 0) throw new Error("Order not found or access denied");

    return { id: orderId, status };
  }

  /**
   * Mark imaging as started
   */
  static async markImagingStarted(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.imagingOrder.update({
      where: { id: orderId, tenantId },
      data: {
        imagingStartedAt: new Date(),
        status: "in_progress",
      },
    });
  }

  /**
   * Mark imaging as completed
   */
  static async markImagingCompleted(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.imagingOrder.update({
      where: { id: orderId, tenantId },
      data: {
        imagingCompletedAt: new Date(),
      },
    });
  }

  /**
   * Mark report as started
   */
  static async markReportStarted(
    tenantId: string,
    orderId: string,
    userId: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.imagingOrder.update({
      where: { id: orderId, tenantId },
      data: {
        reportStartedAt: new Date(),
      },
    });
  }
}
