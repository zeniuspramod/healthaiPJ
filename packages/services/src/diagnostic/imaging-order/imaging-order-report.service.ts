/**
 * Imaging Order Report Service
 *
 * Responsibility: Report management
 *
 * Business Rules:
 * - Handles report upload and updates
 * - Automatically sets workflow timestamps based on status changes
 * - Sets status to 'completed' when report is uploaded
 * - Manages report fields: findings, impression, images
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { getDiagnosticTenantContext } from "@healthai/database";

/**
 * ImagingOrderReportService
 *
 * Handles report upload and updates for imaging orders
 */
export class ImagingOrderReportService {
  /**
   * Upload imaging report
   */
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
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.imagingOrder.update({
      where: { id: orderId, tenantId },
      data: {
        findings: data.findings,
        impression: data.impression,
        radiologistId: data.radiologistId,
        imageUrls: data.imageUrls,
        dicomUrl: data.dicomUrl,
        reportedAt: new Date(),
        status: "completed",
      },
    });
  }

  /**
   * Update imaging order status and report data
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Imaging order ID
   * @param data - Update data
   * @returns Updated imaging order with patient and items
   *
   * Business Logic:
   * - Updates order status and report fields
   * - Automatically sets workflow timestamps based on status changes:
   *   - status='in_progress': Sets imagingStartedAt
   *   - status='completed': Sets imagingCompletedAt
   *   - reportedAt provided: Sets status to 'completed' and imagingCompletedAt
   * - Report workflow timestamps:
   *   - findings or impression provided: Sets reportStartedAt and radiologistId
   * - Always updates updatedAt timestamp
   *
   * Validations:
   * - Order must exist and belong to tenant
   *
   * Side Effects:
   * - Updates imaging order record
   * - Sets workflow timestamps based on status transitions
   */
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
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Build update data
    const updateData: any = {};

    if (data.status) {
      updateData.status = data.status;

      // Set workflow timestamps based on status
      if (data.status === "in_progress") {
        updateData.imagingStartedAt = new Date();
      }
    }

    if (data.findings) updateData.findings = data.findings;
    if (data.impression) updateData.impression = data.impression;
    if (data.imageUrls) updateData.imageUrls = data.imageUrls;
    if (data.radiologistId) updateData.radiologistId = data.radiologistId;

    // Set timestamps for report workflow
    if (data.reportedAt) {
      updateData.reportedAt = data.reportedAt;
      // Don't override status if explicitly provided (e.g., 'draft' for verification workflow)
      if (!data.status) {
        updateData.status = "completed";
        updateData.imagingCompletedAt = new Date();
      }
    }

    // If findings or impression provided, mark report as started
    if (data.findings || data.impression) {
      updateData.reportStartedAt = new Date();
    }

    // If report is being completed, set imaging completed timestamp
    if (data.status === "completed") {
      updateData.imagingCompletedAt = new Date();
    }

    // Always update timestamp
    updateData.updatedAt = new Date();

    // Update imaging order
    const updatedOrder = await db.imagingOrder.update({
      where: {
        id: orderId,
        tenantId,
      },
      data: updateData,
      include: {
        patient: true,
        items: true,
      },
    });

    return updatedOrder;
  }
}
