/**
 * Imaging Order Verification Service
 *
 * Responsibility: Verification workflow management
 *
 * Business Rules:
 * - Manages draft → verified → released workflow
 * - Draft: Report uploaded, awaiting verification
 * - Verified: Report verified, awaiting release
 * - Released: Report released to patient
 * - Creates history records for rejections
 * - Updates commission ledger on release
 * - Syncs appointment status on release
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import { getUserDisplayName } from "./imaging-order-utils";

/**
 * ImagingOrderVerificationService
 *
 * Handles verification workflow for imaging orders
 */
export class ImagingOrderVerificationService {
  /**
   * Get imaging verification queue
   *
   * @param tenantId - Tenant identifier
   * @returns Array of imaging orders awaiting verification or release
   *
   * Business Logic:
   * - Returns orders with status "draft" or "verified" (exclude released)
   * - Draft: Report uploaded, awaiting verification
   * - Verified: Report verified, awaiting release
   * - Includes patient and referring provider information
   * - Includes submitter information (user who uploaded the report)
   * - Orders by priority (urgent first) then by reportedAt (oldest first)
   *
   * Validations:
   * - Tenant context required
   *
   * Side Effects:
   * - None (read-only operation)
   */
  static async getVerificationQueue(tenantId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const orders = await db.imagingOrder.findMany({
      where: {
        tenantId,
        status: {
          in: ["draft", "verified"], // Include both draft and verified (exclude released)
        },
      },
      include: {
        patient: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            mrn: true,
          },
        },
        referringProvider: {
          select: {
            id: true,
            name: true,
          },
        },
        items: {
          select: {
            id: true,
            serviceName: true,
          },
        },
      },
      orderBy: [
        { priority: "desc" }, // urgent first
        { reportedAt: "asc" }, // oldest first
      ],
    });

    // Transform to include submittedBy information
    const ordersWithSubmitter = await Promise.all(
      orders.map(async (order) => {
        const submittedBy = await getUserDisplayName(db, order.radiologistId);

        return {
          ...order,
          submittedBy,
        };
      }),
    );

    return ordersWithSubmitter;
  }

  /**
   * Verify an imaging report
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Imaging order ID
   * @param verifiedBy - User ID of verifier
   * @returns Verified imaging order
   *
   * Business Logic:
   * - Changes status from "draft" to "verified"
   * - Sets radiologistId (verifier) field
   * - Only allows verification of draft reports
   *
   * Validations:
   * - Order must exist and belong to tenant
   * - Order status must be "draft"
   * - Order must have findings and impression
   *
   * Side Effects:
   * - Updates imaging order status to "verified"
   * - Sets radiologist ID (verifier)
   */
  static async verifyReport(
    tenantId: string,
    orderId: string,
    verifiedBy: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify order exists and is in draft status
    const order = await db.imagingOrder.findFirst({
      where: { id: orderId, tenantId },
    });

    if (!order) {
      throw new Error("Imaging order not found");
    }

    if (order.status !== "draft") {
      throw new Error("Only draft reports can be verified");
    }

    if (!order.findings || !order.impression) {
      throw new Error(
        "Report must have findings and impression to be verified",
      );
    }

    // Update to verified status
    const verifiedOrder = await db.imagingOrder.update({
      where: { id: orderId, tenantId },
      data: {
        status: "verified",
        radiologistId: verifiedBy, // Store verifier ID
        updatedAt: new Date(),
      },
      include: {
        patient: true,
        items: true,
        referringProvider: true,
      },
    });

    return verifiedOrder;
  }

  /**
   * Reject an imaging report
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Imaging order ID
   * @param reason - Rejection reason
   * @param rejectedBy - User ID of rejector
   * @returns Rejected imaging order
   *
   * Business Logic:
   * - Reverts status from "draft" back to "completed"
   * - Creates history record with rejection reason
   * - Clears report data (findings, impression, images)
   * - Order appears back in Reporting tab for technician to fix
   *
   * Validations:
   * - Order must exist and belong to tenant
   * - Order status must be "draft"
   * - Rejection reason required
   *
   * Side Effects:
   * - Creates imaging order history record
   * - Reverts order status to "completed" (appears in Reporting tab)
   * - Clears report fields for re-upload
   */
  static async rejectReport(
    tenantId: string,
    orderId: string,
    reason: string,
    rejectedBy: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.$transaction(async (tx) => {
      // Verify order exists and is in draft status
      const order = await tx.imagingOrder.findFirst({
        where: { id: orderId, tenantId },
      });

      if (!order) {
        throw new Error("Imaging order not found");
      }

      if (order.status !== "draft") {
        throw new Error("Only draft reports can be rejected");
      }

      if (!reason || reason.trim().length === 0) {
        throw new Error("Rejection reason is required");
      }

      // Create history record
      await tx.imagingOrderHistory.create({
        data: {
          orderId: orderId,
          status: "rejected",
          previousStatus: order.status,
          changedBy: rejectedBy,
          reason: reason,
        },
      });

      // Revert order status to "completed" and clear report data
      // This makes it appear back in Reporting tab for technician to re-upload
      const rejectedOrder = await tx.imagingOrder.update({
        where: { id: orderId, tenantId },
        data: {
          status: "completed",
          findings: null,
          impression: null,
          imageUrls: [],
          reportedAt: null,
          updatedAt: new Date(),
        },
        include: {
          patient: true,
          items: true,
          referringProvider: true,
        },
      });

      return rejectedOrder;
    });
  }

  /**
   * Release a verified imaging report to patient
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Imaging order ID
   * @param deliveryMode - How report will be delivered
   * @returns Released imaging order
   *
   * Business Logic:
   * - Changes status from "verified" to "released"
   * - Sets delivery mode and timestamp
   * - Only allows release of verified reports
   * - Updates commission ledger from "pending" to "payable"
   * - Syncs appointment status if linked
   *
   * Validations:
   * - Order must exist and belong to tenant
   * - Order status must be "verified"
   *
   * Side Effects:
   * - Updates imaging order status to "released"
   * - Updates commission ledger status
   * - Syncs appointment status
   * - Triggers notification to patient (future enhancement)
   */
  static async releaseReport(
    tenantId: string,
    orderId: string,
    deliveryMode: string = "portal",
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    return await db.$transaction(async (tx) => {
      // Verify order exists and is verified
      const order = await tx.imagingOrder.findFirst({
        where: { id: orderId, tenantId },
      });

      if (!order) {
        throw new Error("Imaging order not found");
      }

      if (order.status !== "verified") {
        throw new Error("Only verified reports can be released");
      }

      // Update to released status
      const releasedOrder = await tx.imagingOrder.update({
        where: { id: orderId, tenantId },
        data: {
          status: "released",
          updatedAt: new Date(),
        },
        include: {
          patient: true,
          items: true,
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
          status: "payable", // Report released, commission now payable
        },
      });

      // Sync appointment status if this order is linked to an appointment
      // Find appointment by serviceId (which links to this imaging order)
      const appointment = await tx.appointment.findFirst({
        where: {
          tenantId,
          serviceId: orderId,
          serviceType: "imaging",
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
          "imaging",
        );
      }

      return releasedOrder;
    });
  }

  /**
   * Get imaging order history
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Imaging order ID
   * @returns Array of history records with user names
   *
   * Business Logic:
   * - Fetches all history records for the order
   * - Transforms user IDs to user names for display
   * - Orders by createdAt descending (newest first)
   *
   * Validations:
   * - Order must exist and belong to tenant
   *
   * Side Effects:
   * - None (read-only operation)
   */
  static async getOrderHistory(tenantId: string, orderId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify order exists and belongs to tenant
    const order = await db.imagingOrder.findFirst({
      where: { id: orderId, tenantId },
    });

    if (!order) {
      throw new Error("Imaging order not found");
    }

    // Get history records
    const history = await db.imagingOrderHistory.findMany({
      where: { orderId },
      orderBy: { createdAt: "desc" },
    });

    // Transform history to include user names instead of IDs
    const historyWithNames = await Promise.all(
      history.map(async (record) => {
        const changedByName = await getUserDisplayName(db, record.changedBy);

        return {
          ...record,
          changedBy: changedByName,
        };
      }),
    );

    return historyWithNames;
  }

  /**
   * Resend a released imaging report via selected delivery modes
   *
   * @param tenantId - Tenant identifier
   * @param orderId - Imaging order ID
   * @param deliveryModes - Array of delivery modes (whatsapp, sms, email)
   * @returns Imaging order with patient details
   *
   * Business Logic:
   * - Order must be in 'released' status
   * - Validates patient contact information for selected modes
   * - Creates history record for resend action
   * - Does NOT change order status
   * - Does NOT send notifications (API layer responsibility)
   *
   * Validations:
   * - Order must exist and belong to tenant
   * - Order status must be 'released'
   * - Patient must have contact info for selected modes
   *
   * Side Effects:
   * - Creates imaging order history record
   *
   * Note: The API layer must handle actual notification sending via
   * communication services after this method returns successfully.
   */
  static async resendImagingReport(
    tenantId: string,
    orderId: string,
    deliveryModes: string[],
  ): Promise<any> {
    try {
      const { db } = await getDiagnosticTenantContext(tenantId);

      return db.$transaction(async (tx) => {
        // Step 1: Get existing order with patient details
        const existing = await tx.imagingOrder.findFirst({
          where: { id: orderId, tenantId },
          include: {
            patient: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                mrn: true,
                dateOfBirth: true,
                phone: true,
                email: true,
              },
            },
          },
        });

        if (!existing) {
          throw new Error(`Imaging order not found: ${orderId}`);
        }

        if (existing.status !== "released") {
          throw new Error(
            `Imaging order is not released. Current status: ${existing.status}`,
          );
        }

        // Step 2: Validate patient contact information
        const patient = existing.patient;

        if (
          deliveryModes.includes("whatsapp") ||
          deliveryModes.includes("sms")
        ) {
          if (!patient.phone) {
            throw new Error(
              "Patient phone number is required for WhatsApp/SMS delivery",
            );
          }
        }

        if (deliveryModes.includes("email")) {
          if (!patient.email) {
            throw new Error("Patient email is required for email delivery");
          }
        }

        // Step 3: Create history record for resend action
        await tx.imagingOrderHistory.create({
          data: {
            orderId,
            status: "released", // Status doesn't change
            previousStatus: "released",
            reason: `Report resent via ${deliveryModes.join(", ")}`,
          },
        });

        // Return order with patient data
        // API layer will use this to send notifications
        return existing;
      });
    } catch (error) {
      console.error(
        "[ImagingOrderVerificationService] Error in resendImagingReport:",
        error,
      );
      throw error;
    }
  }
}
