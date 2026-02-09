/**
 * Scheduling Repository
 *
 * Data access layer for OPD Scheduling. Wraps Shift, StaffShift, and
 * Appointment Prisma models. CRUD only — no business logic. Tenant
 * isolation enforced on all queries.
 *
 * @module SchedulingRepository
 */

import { getHospitalTenantContext } from "@healthai/database";

import type { ConfigureOpdShift, BookAppointment } from "./scheduling.contract";
import {
  shiftNotFoundError,
  appointmentNotFoundError,
  schedulingDatabaseError,
} from "./scheduling.errors";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Appointment status value for cancelled records */
const STATUS_CANCELLED = "CANCELLED";

/** Appointment status value for scheduled records */
const STATUS_SCHEDULED = "SCHEDULED";

/** Default consultation duration when shift field is null */
const DEFAULT_DURATION = 30;

/** Fields to select when querying Shift for OPD data */
const OPD_SHIFT_SELECT = {
  id: true,
  name: true,
  code: true,
  departmentId: true,
  startTime: true,
  endTime: true,
  daysOfWeek: true,
  consultationDuration: true,
  maxPatients: true,
  bufferTime: true,
  breakStartTime: true,
  breakEndTime: true,
} as const;

// =============================================================================
// TYPES
// =============================================================================

/** OPD shift record with scheduling fields from Shift + StaffShift join */
export interface OpdShiftRecord {
  shiftId: string;
  shiftName: string;
  shiftCode: string;
  departmentId: string | null;
  startTime: string;
  endTime: string;
  daysOfWeek: string[];
  consultationDuration: number;
  maxPatients: number;
  bufferTime: number;
  breakStartTime: string | null;
  breakEndTime: string | null;
  staffShiftId: string;
  effectiveFrom: Date;
  effectiveTo: Date | null;
}

/** Appointment record shape returned from create/update operations */
export interface AppointmentRecord {
  id: string;
  tenantId: string;
  patientId: string;
  providerId: string;
  providerName: string | null;
  departmentId: string | null;
  appointmentDate: Date;
  startTime: Date;
  endTime: Date;
  duration: number;
  status: string;
  consultationType: string;
  reasonForVisit: string | null;
  isFollowUp: boolean;
  rescheduledFrom: string | null;
  rescheduledTo: string | null;
  rescheduledAt: Date | null;
  rescheduledBy: string | null;
  cancelledAt: Date | null;
  cancelledBy: string | null;
  cancellationReason: string | null;
  bookingSource: string;
  confirmationSent: boolean;
  createdAt: Date;
}

// =============================================================================
// HELPERS
// =============================================================================

/**
 * Wraps a database operation with standardised error handling
 *
 * @param operation - Name of the calling operation (for diagnostics)
 * @param fn - Async function to execute
 * @returns Result of the wrapped function
 * @throws {OpdSchedulingError} On database failure
 */
async function withErrorHandling<T>(
  operation: string,
  fn: () => Promise<T>,
): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof Error && error.name === "OpdSchedulingError") {
      throw error;
    }
    throw schedulingDatabaseError(operation);
  }
}

/** Maps a raw StaffShift+Shift join result to an OpdShiftRecord */
function toOpdShiftRecord(row: Record<string, unknown>): OpdShiftRecord {
  const shift = row.shift as Record<string, unknown>;
  return {
    shiftId: shift.id as string,
    shiftName: shift.name as string,
    shiftCode: shift.code as string,
    departmentId: (shift.departmentId as string) ?? null,
    startTime: shift.startTime as string,
    endTime: shift.endTime as string,
    daysOfWeek: shift.daysOfWeek as string[],
    consultationDuration:
      (shift.consultationDuration as number) ?? DEFAULT_DURATION,
    maxPatients: (shift.maxPatients as number) ?? 0,
    bufferTime: (shift.bufferTime as number) ?? 0,
    breakStartTime: (shift.breakStartTime as string) ?? null,
    breakEndTime: (shift.breakEndTime as string) ?? null,
    staffShiftId: row.id as string,
    effectiveFrom: row.effectiveFrom as Date,
    effectiveTo: (row.effectiveTo as Date) ?? null,
  };
}

/** Builds a DateTime from a date and HH:MM time string */
function buildDateTime(date: Date, time: string): Date {
  const [hours, minutes] = time.split(":").map(Number);
  const result = new Date(date);
  result.setUTCHours(hours ?? 0, minutes ?? 0, 0, 0);
  return result;
}

// =============================================================================
// REPOSITORY
// =============================================================================

/**
 * Scheduling Repository — Data access for OPD scheduling operations
 *
 * All queries enforce tenant isolation via tenantId filtering.
 *
 * @class SchedulingRepository
 */
export class SchedulingRepository {
  /**
   * Updates OPD scheduling fields on an existing Shift record
   *
   * @param tenantId - Tenant identifier for isolation
   * @param shiftId - Shift record ID to update
   * @param data - OPD configuration fields to set
   * @returns Updated Shift record (raw)
   * @throws {OpdSchedulingError} NF_SHIFT_NOT_FOUND or SYS_DATABASE_ERROR
   */
  static async updateShiftOpdFields(
    tenantId: string,
    shiftId: string,
    data: ConfigureOpdShift,
  ): Promise<Record<string, unknown>> {
    return withErrorHandling("updateShiftOpdFields", async () => {
      const { db } = await getHospitalTenantContext(tenantId);
      const existing = await db.shift.findFirst({
        where: { id: shiftId, tenantId },
      });
      if (!existing) throw shiftNotFoundError(shiftId);

      return db.shift.update({
        where: { id: shiftId },
        data: {
          consultationDuration: data.consultationDuration,
          maxPatients: data.maxPatients,
          bufferTime: data.bufferTime,
          breakStartTime: data.breakStartTime ?? null,
          breakEndTime: data.breakEndTime ?? null,
        },
      }) as unknown as Record<string, unknown>;
    });
  }

  /**
   * Finds OPD-configured shifts for a provider
   *
   * Queries StaffShift joined with Shift where consultationDuration
   * is not null, shift.isActive=true, and staffShift.isActive=true.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param providerId - Staff member (provider/doctor) ID
   * @returns Array of OPD shift records with scheduling parameters
   * @throws {OpdSchedulingError} SYS_DATABASE_ERROR on database failure
   */
  static async findOpdShiftsForProvider(
    tenantId: string,
    providerId: string,
  ): Promise<OpdShiftRecord[]> {
    return withErrorHandling("findOpdShiftsForProvider", async () => {
      const { db } = await getHospitalTenantContext(tenantId);

      const staffShifts = await db.staffShift.findMany({
        where: {
          tenantId,
          staffMemberId: providerId,
          isActive: true,
          shift: { isActive: true, consultationDuration: { not: null } },
        },
        include: { shift: { select: OPD_SHIFT_SELECT } },
      });

      return staffShifts.map((row: unknown) =>
        toOpdShiftRecord(row as Record<string, unknown>),
      );
    });
  }

  /**
   * Counts non-cancelled appointments for a provider in a time slot
   *
   * @param tenantId - Tenant identifier for isolation
   * @param providerId - Provider (doctor) ID
   * @param date - Appointment date to check
   * @param startTime - Slot start time as Date
   * @param endTime - Slot end time as Date
   * @returns Count of non-cancelled appointments in the slot
   * @throws {OpdSchedulingError} SYS_DATABASE_ERROR on database failure
   */
  static async countAppointmentsInSlot(
    tenantId: string,
    providerId: string,
    date: Date,
    startTime: Date,
    endTime: Date,
  ): Promise<number> {
    return withErrorHandling("countAppointmentsInSlot", async () => {
      const { db } = await getHospitalTenantContext(tenantId);
      return db.appointment.count({
        where: {
          tenantId,
          providerId,
          appointmentDate: date,
          startTime: { gte: startTime },
          endTime: { lte: endTime },
          status: { not: STATUS_CANCELLED },
        },
      });
    });
  }

  /**
   * Creates an Appointment record with all scheduling fields
   *
   * @param tenantId - Tenant identifier for isolation
   * @param data - Booking request data from the contract
   * @param endTime - Computed end time for the appointment
   * @param duration - Consultation duration in minutes
   * @returns Created appointment record
   * @throws {OpdSchedulingError} SYS_DATABASE_ERROR on database failure
   */
  static async createAppointment(
    tenantId: string,
    data: BookAppointment,
    endTime: Date,
    duration: number,
  ): Promise<AppointmentRecord> {
    return withErrorHandling("createAppointment", async () => {
      const { db } = await getHospitalTenantContext(tenantId);
      const start = buildDateTime(data.appointmentDate, data.startTime);

      const created = await db.appointment.create({
        data: {
          tenantId,
          patientId: data.patientId,
          providerId: data.providerId,
          appointmentDate: data.appointmentDate,
          startTime: start,
          endTime,
          duration,
          status: STATUS_SCHEDULED,
          reasonForVisit: data.reasonForVisit ?? null,
          bookingSource: "reception",
          confirmationSent: false,
        },
      });
      return created as unknown as AppointmentRecord;
    });
  }

  /**
   * Updates an appointment for rescheduling
   *
   * Sets rescheduledTo on the original appointment. The caller creates
   * the new appointment and links rescheduledFrom separately.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Original appointment ID to reschedule
   * @param newAppointmentId - ID of the newly created appointment
   * @param rescheduledBy - User ID performing the reschedule
   * @returns Updated original appointment record
   * @throws {OpdSchedulingError} NF_APPOINTMENT_NOT_FOUND or SYS_DATABASE_ERROR
   */
  static async updateAppointmentReschedule(
    tenantId: string,
    appointmentId: string,
    newAppointmentId: string,
    rescheduledBy: string,
  ): Promise<AppointmentRecord> {
    return withErrorHandling("updateAppointmentReschedule", async () => {
      const { db } = await getHospitalTenantContext(tenantId);
      const existing = await db.appointment.findFirst({
        where: { id: appointmentId, tenantId },
      });
      if (!existing) throw appointmentNotFoundError(appointmentId);

      const updated = await db.appointment.update({
        where: { id: appointmentId },
        data: {
          rescheduledTo: newAppointmentId,
          rescheduledAt: new Date(),
          rescheduledBy,
        },
      });
      return updated as unknown as AppointmentRecord;
    });
  }

  /**
   * Cancels an appointment by updating status and cancellation details
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Appointment ID to cancel
   * @param cancelledBy - User ID performing the cancellation
   * @param reason - Reason for cancellation
   * @returns Updated appointment record with cancellation details
   * @throws {OpdSchedulingError} NF_APPOINTMENT_NOT_FOUND or SYS_DATABASE_ERROR
   */
  static async cancelAppointment(
    tenantId: string,
    appointmentId: string,
    cancelledBy: string,
    reason: string,
  ): Promise<AppointmentRecord> {
    return withErrorHandling("cancelAppointment", async () => {
      const { db } = await getHospitalTenantContext(tenantId);
      const existing = await db.appointment.findFirst({
        where: { id: appointmentId, tenantId },
      });
      if (!existing) throw appointmentNotFoundError(appointmentId);

      const updated = await db.appointment.update({
        where: { id: appointmentId },
        data: {
          status: STATUS_CANCELLED,
          cancelledAt: new Date(),
          cancelledBy,
          cancellationReason: reason,
        },
      });
      return updated as unknown as AppointmentRecord;
    });
  }
}
