/**
 * Unified Appointment Lifecycle Service
 *
 * Responsibility: Appointment lifecycle management (reschedule, cancel, confirm)
 *
 * Business Rules:
 * - Reschedule: Release old capacity, reserve new capacity, update appointment
 * - Cancel: Release capacity, update appointment status
 * - Confirm: Simple status update
 *
 * CRITICAL: rescheduleAppointment and cancelAppointment use transactions
 *
 * Follows ADR-001: Service Layer Pattern
 */

import { getDiagnosticTenantContext } from "@healthai/database";
import { CapacityService } from "../capacity/capacity-orchestrator.service";

/**
 * UnifiedAppointmentLifecycleService
 *
 * Handles appointment lifecycle transitions
 */
export class UnifiedAppointmentLifecycleService {
  /**
   * Reschedule appointment with capacity management
   *
   * CRITICAL FIX: Wrapped in transaction to ensure atomicity
   *
   * @param tenantId - Tenant identifier
   * @param appointmentId - Appointment ID
   * @param newCapacityBlockId - New capacity block ID
   * @param newDate - New appointment date
   * @param newTime - New appointment time
   * @returns Updated appointment
   *
   * Business Logic:
   * - Validates new capacity block exists and has sufficient capacity
   * - Releases old capacity
   * - Reserves new capacity
   * - Updates appointment with new date/time/capacity
   * - All operations wrapped in transaction for atomicity
   *
   * Transaction Boundary:
   * - Get current appointment
   * - Validate new capacity block
   * - Release old capacity
   * - Reserve new capacity
   * - Update appointment
   *
   * NOTE: Currently CapacityService doesn't accept tx parameter
   * TODO: Update CapacityService to accept optional tx parameter for full atomicity
   */
  static async rescheduleAppointment(
    tenantId: string,
    appointmentId: string,
    newCapacityBlockId: string,
    newDate: Date,
    newTime: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // CRITICAL: Wrap in transaction to ensure atomicity
    return await db.$transaction(async (tx) => {
      // 1. Get current appointment with tenant verification
      const currentAppointment = await tx.appointment.findUnique({
        where: {
          id: appointmentId,
          tenantId, // Verify tenant ownership
        },
      });

      if (!currentAppointment) {
        throw new Error("Appointment not found");
      }

      // 2. Validate new capacity block
      const newCapacityBlock = await tx.capacityBlock.findUnique({
        where: {
          id: newCapacityBlockId,
          tenantId, // Verify tenant ownership
        },
      });

      if (!newCapacityBlock) {
        throw new Error("New capacity block not found");
      }

      if (
        newCapacityBlock.availableCapacity < currentAppointment.capacityWeight
      ) {
        throw new Error(
          `Insufficient capacity. Required: ${currentAppointment.capacityWeight}, Available: ${newCapacityBlock.availableCapacity}`,
        );
      }

      // 3. Release old capacity using CapacityService
      // NOTE: CapacityService currently doesn't accept tx parameter
      // This is a limitation - ideally we'd pass tx to ensure full atomicity
      if (currentAppointment.capacityBlockId) {
        await CapacityService.releaseCapacity(
          tenantId,
          currentAppointment.capacityBlockId,
          currentAppointment.capacityWeight,
          true, // wasScheduled
        );
      }

      // 4. Reserve new capacity using CapacityService
      // NOTE: CapacityService currently doesn't accept tx parameter
      await CapacityService.reserveCapacity(
        tenantId,
        newCapacityBlockId,
        currentAppointment.capacityWeight,
      );

      // 5. Update appointment with tenant verification
      const appointment = await tx.appointment.update({
        where: {
          id: appointmentId,
          tenantId, // Verify tenant ownership
        },
        data: {
          capacityBlockId: newCapacityBlockId,
          appointmentDate: newDate,
          appointmentTime: newTime,
          status: "scheduled", // Reset to scheduled after reschedule
        },
        include: {
          patient: true,
        },
      });

      return appointment;
    });
  }

  /**
   * Cancel appointment with capacity release
   *
   * CRITICAL FIX: Wrapped in transaction to ensure atomicity
   *
   * @param tenantId - Tenant identifier
   * @param appointmentId - Appointment ID
   * @param reason - Cancellation reason
   * @returns Cancelled appointment
   *
   * Business Logic:
   * - Releases capacity if appointment has capacity block
   * - Updates appointment status to cancelled
   * - Records cancellation timestamp and reason
   * - All operations wrapped in transaction for atomicity
   *
   * Transaction Boundary:
   * - Get appointment
   * - Release capacity
   * - Update appointment status
   *
   * NOTE: Currently CapacityService doesn't accept tx parameter
   * TODO: Update CapacityService to accept optional tx parameter for full atomicity
   */
  static async cancelAppointment(
    tenantId: string,
    appointmentId: string,
    reason: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // CRITICAL: Wrap in transaction to ensure atomicity
    return await db.$transaction(async (tx) => {
      // 1. Get appointment with tenant verification
      const appointment = await tx.appointment.findUnique({
        where: {
          id: appointmentId,
          tenantId, // Verify tenant ownership
        },
      });

      if (!appointment) {
        throw new Error("Appointment not found");
      }

      // 2. Release capacity using CapacityService
      // NOTE: CapacityService currently doesn't accept tx parameter
      // This is a limitation - ideally we'd pass tx to ensure full atomicity
      if (appointment.capacityBlockId) {
        await CapacityService.releaseCapacity(
          tenantId,
          appointment.capacityBlockId,
          appointment.capacityWeight,
          true, // wasScheduled
        );
      }

      // 3. Update appointment status
      const cancelledAppointment = await tx.appointment.update({
        where: {
          id: appointmentId,
          tenantId, // Verify tenant ownership
        },
        data: {
          status: "cancelled",
          cancelledAt: new Date(),
          cancellationReason: reason,
        },
        include: {
          patient: true,
        },
      });

      return cancelledAppointment;
    });
  }

  /**
   * Confirm appointment (Voice Agent)
   *
   * Simple status update - no transaction needed
   */
  static async confirmAppointment(tenantId: string, appointmentId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const appointment = await db.appointment.update({
      where: {
        id: appointmentId,
        tenantId, // Verify tenant ownership
      },
      data: { status: "confirmed" },
      include: { patient: true },
    });

    return appointment;
  }
}
