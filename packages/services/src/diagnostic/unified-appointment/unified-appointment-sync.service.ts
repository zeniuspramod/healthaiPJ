/**
 * Unified Appointment Sync Service
 *
 * Responsibility: Status synchronization between appointments and orders
 *
 * Business Rules:
 * - Syncs appointment status when order status changes
 * - Maps order status to appointment status
 * - Skips cancelled appointments
 * - Logs all status changes for audit trail
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { getDiagnosticTenantContext } from "@healthai/database";

/**
 * UnifiedAppointmentSyncService
 *
 * Handles status synchronization between appointments and orders
 */
export class UnifiedAppointmentSyncService {
  /**
   * Sync appointment status based on order status
   *
   * Automatically updates appointment status when the associated order status changes.
   * This ensures appointments reflect the current state of their orders.
   *
   * @param tenantId - Tenant identifier (diagnostic center ID)
   * @param appointmentId - Appointment ID to update
   * @param orderStatus - Current status of the order
   * @param orderType - Type of order: "lab" or "imaging"
   *
   * @returns Promise<void>
   *
   * Business Logic:
   * - Skips update if appointment not found
   * - Skips update if appointment is cancelled
   * - Skips update if appointment already has the target status
   * - Marks appointment as "completed" when order status is "released"
   * - Sets completedAt timestamp when marking as completed
   * - Logs all status changes for audit trail
   *
   * Status Mapping:
   * - Order status "released" → Appointment status "completed"
   *
   * Use Cases:
   * - Lab order results released → Mark appointment completed
   * - Imaging order results released → Mark appointment completed
   * - Works for all booking types: scheduled, walk-in, home collection
   */
  static async syncAppointmentStatusFromOrder(
    tenantId: string,
    appointmentId: string,
    orderStatus: string,
    orderType: "lab" | "imaging",
  ): Promise<void> {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Get current appointment with tenant verification
    const appointment = await db.appointment.findUnique({
      where: {
        id: appointmentId,
        tenantId,
      },
      select: {
        id: true,
        status: true,
      },
    });

    // Skip if appointment not found or already cancelled
    if (!appointment || appointment.status === "cancelled") {
      return;
    }

    // Determine new appointment status based on order status
    let newAppointmentStatus: string | null = null;

    if (orderStatus === "released") {
      newAppointmentStatus = "completed";
    }
    // Future: Add more status mappings as needed

    // Only update if status should change and is different from current
    if (newAppointmentStatus && appointment.status !== newAppointmentStatus) {
      await db.appointment.update({
        where: {
          id: appointmentId,
          tenantId,
        },
        data: {
          status: newAppointmentStatus,
          completedAt: orderStatus === "released" ? new Date() : undefined,
        },
      });

      console.log(
        `[AppointmentSync] Updated appointment ${appointmentId} status from ${appointment.status} to ${newAppointmentStatus} based on ${orderType} order status: ${orderStatus}`,
      );
    }
  }
}
