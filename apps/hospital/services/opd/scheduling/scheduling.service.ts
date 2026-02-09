/**
 * Scheduling Service
 * Location: apps/hospital/services/opd/scheduling/scheduling.service.ts
 *
 * Business logic for OPD appointment scheduling: shift configuration,
 * slot availability computation, booking, rescheduling, and cancellation.
 * All operations enforce tenant isolation.
 *
 * @module SchedulingService
 */

import type {
  ConfigureOpdShift,
  BookAppointment,
  SlotResponse,
} from "./scheduling.contract";
import type {
  OpdShiftRecord,
  AppointmentRecord,
} from "./scheduling.repository";
import { SchedulingRepository } from "./scheduling.repository";
import {
  OpdSchedulingError,
  OpdSchedulingErrorCodes,
  slotFullError,
} from "./scheduling.errors";
import {
  parseTime,
  buildDateTime,
  generateTimeSlots,
  isDateInPast,
  getDayName,
  enumerateDates,
  computeSlotStatus,
} from "./scheduling.helpers";

// =============================================================================
// CONSTANTS
// =============================================================================

/** System user ID for automated reschedule/cancel operations */
const SYSTEM_USER = "system";

// =============================================================================
// SERVICE
// =============================================================================

/**
 * Scheduling Service — OPD appointment scheduling business logic
 *
 * Manages doctor roster configuration, slot availability computation,
 * appointment booking with slot validation, rescheduling with appointment
 * linking, and cancellation with slot release.
 *
 * @class SchedulingService
 */
export class SchedulingService {
  /**
   * Configures OPD scheduling fields on an existing Shift
   *
   * @param tenantId - Tenant identifier for isolation
   * @param data - OPD shift configuration
   * @returns Updated shift record
   * @throws {OpdSchedulingError} NF_SHIFT_NOT_FOUND or SYS_DATABASE_ERROR
   *
   * @example
   * ```typescript
   * await SchedulingService.configureOpdShift('t1', {
   *   shiftId: 'shift_abc', consultationDuration: 20, maxPatients: 30,
   * })
   * ```
   */
  static async configureOpdShift(
    tenantId: string,
    data: ConfigureOpdShift,
  ): Promise<Record<string, unknown>> {
    return SchedulingRepository.updateShiftOpdFields(
      tenantId,
      data.shiftId,
      data,
    );
  }

  /**
   * Computes available slots for a provider across a date range
   *
   * For each date, finds matching OPD shifts by day-of-week, generates
   * time slots, counts existing appointments, and returns enriched slots.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param providerId - Provider (doctor) ID
   * @param fromDate - Start of date range (inclusive)
   * @param toDate - End of date range (inclusive)
   * @returns Array of SlotResponse with availability data
   * @throws {OpdSchedulingError} SYS_DATABASE_ERROR on database failure
   *
   * @example
   * ```typescript
   * const slots = await SchedulingService.getAvailableSlots(
   *   't1', 'doc_1', new Date('2026-03-15'), new Date('2026-03-17'),
   * )
   * ```
   */
  static async getAvailableSlots(
    tenantId: string,
    providerId: string,
    fromDate: Date,
    toDate: Date,
  ): Promise<SlotResponse[]> {
    const shifts = await SchedulingRepository.findOpdShiftsForProvider(
      tenantId,
      providerId,
    );
    if (shifts.length === 0) return [];

    const results: SlotResponse[] = [];
    for (const date of enumerateDates(fromDate, toDate)) {
      const dayName = getDayName(date);
      const matched = shifts.filter((s) =>
        s.daysOfWeek.map((d) => d.toLowerCase()).includes(dayName),
      );
      for (const shift of matched) {
        results.push(
          ...(await enrichSlotsForShift(tenantId, providerId, date, shift)),
        );
      }
    }
    return results;
  }

  /**
   * Books an appointment in an available slot
   *
   * Validates date is not in the past, checks slot availability,
   * creates the appointment, and marks confirmation flag (best-effort).
   *
   * @param tenantId - Tenant identifier for isolation
   * @param data - Booking request with patient, provider, date, time
   * @returns Created appointment record
   * @throws {OpdSchedulingError} BIZ_PAST_DATE, CONF_SLOT_FULL, or SYS_DATABASE_ERROR
   *
   * @example
   * ```typescript
   * await SchedulingService.bookAppointment('t1', {
   *   patientId: 'pat_1', providerId: 'doc_1',
   *   appointmentDate: new Date('2026-03-15'), startTime: '10:00',
   * })
   * ```
   */
  static async bookAppointment(
    tenantId: string,
    data: BookAppointment,
  ): Promise<AppointmentRecord> {
    if (isDateInPast(data.appointmentDate)) {
      throw new OpdSchedulingError(OpdSchedulingErrorCodes.BIZ_PAST_DATE);
    }
    const slot = await findMatchingSlot(tenantId, data);
    const endTime = buildDateTime(data.appointmentDate, slot.endTime);
    const duration =
      parseTime(slot.endTime).totalMinutes -
      parseTime(slot.startTime).totalMinutes;

    const appointment = await SchedulingRepository.createAppointment(
      tenantId,
      data,
      endTime,
      duration,
    );
    await markConfirmationBestEffort(tenantId, appointment.id);
    return appointment;
  }

  /**
   * Reschedules an appointment to a new date/time
   *
   * Books a new appointment at the target slot, then links the original
   * to the new one via rescheduledTo/rescheduledFrom fields.
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Original appointment ID to reschedule
   * @param newDate - New appointment date
   * @param newTime - New start time in HH:MM format
   * @returns Newly created appointment record
   * @throws {OpdSchedulingError} BIZ_PAST_DATE, CONF_SLOT_FULL, NF_APPOINTMENT_NOT_FOUND
   *
   * @example
   * ```typescript
   * await SchedulingService.rescheduleAppointment(
   *   't1', 'appt_old', new Date('2026-03-20'), '14:00',
   * )
   * ```
   */
  static async rescheduleAppointment(
    tenantId: string,
    appointmentId: string,
    newDate: Date,
    newTime: string,
  ): Promise<AppointmentRecord> {
    const original = await getOriginalAppointment(tenantId, appointmentId);
    const newAppointment = await SchedulingService.bookAppointment(tenantId, {
      patientId: original.patientId,
      providerId: original.providerId,
      appointmentDate: newDate,
      startTime: newTime,
      consultationType:
        original.consultationType as BookAppointment["consultationType"],
      reasonForVisit: original.reasonForVisit ?? undefined,
    });
    await SchedulingRepository.updateAppointmentReschedule(
      tenantId,
      appointmentId,
      newAppointment.id,
      SYSTEM_USER,
    );
    return newAppointment;
  }

  /**
   * Cancels an appointment and releases the slot
   *
   * @param tenantId - Tenant identifier for isolation
   * @param appointmentId - Appointment ID to cancel
   * @param reason - Cancellation reason
   * @returns Updated appointment record with cancellation details
   * @throws {OpdSchedulingError} NF_APPOINTMENT_NOT_FOUND or SYS_DATABASE_ERROR
   *
   * @example
   * ```typescript
   * await SchedulingService.cancelAppointment('t1', 'appt_123', 'Patient request')
   * ```
   */
  static async cancelAppointment(
    tenantId: string,
    appointmentId: string,
    reason: string,
  ): Promise<AppointmentRecord> {
    return SchedulingRepository.cancelAppointment(
      tenantId,
      appointmentId,
      SYSTEM_USER,
      reason,
    );
  }
}

// =============================================================================
// PRIVATE HELPERS
// =============================================================================

/** Enriches raw time slots with booking counts for a shift on a date */
async function enrichSlotsForShift(
  tenantId: string,
  providerId: string,
  date: Date,
  shift: OpdShiftRecord,
): Promise<SlotResponse[]> {
  const results: SlotResponse[] = [];
  for (const raw of generateTimeSlots(shift)) {
    const bookedSlots = await SchedulingRepository.countAppointmentsInSlot(
      tenantId,
      providerId,
      date,
      buildDateTime(date, raw.startTime),
      buildDateTime(date, raw.endTime),
    );
    const availableSlots = Math.max(0, shift.maxPatients - bookedSlots);
    results.push({
      date,
      startTime: raw.startTime,
      endTime: raw.endTime,
      providerId,
      providerName: shift.shiftName,
      departmentId: shift.departmentId,
      totalSlots: shift.maxPatients,
      bookedSlots,
      availableSlots,
      status: computeSlotStatus(bookedSlots, shift.maxPatients),
    });
  }
  return results;
}

/** Finds and validates a matching available slot for a booking request */
async function findMatchingSlot(
  tenantId: string,
  data: BookAppointment,
): Promise<SlotResponse> {
  const slots = await SchedulingService.getAvailableSlots(
    tenantId,
    data.providerId,
    data.appointmentDate,
    data.appointmentDate,
  );
  const match = slots.find((s) => s.startTime === data.startTime);
  if (!match || match.availableSlots === 0) {
    throw slotFullError({
      date: data.appointmentDate.toISOString(),
      startTime: data.startTime,
    });
  }
  return match;
}

/** Marks confirmation flag on an appointment (best-effort, silent on failure) */
async function markConfirmationBestEffort(
  tenantId: string,
  appointmentId: string,
): Promise<void> {
  try {
    const { markConfirmationSent } =
      await import("../shared/notification-flags");
    await markConfirmationSent(tenantId, appointmentId);
  } catch {
    // Best-effort: notification failure should not block booking
  }
}

/** Fetches the original appointment record for rescheduling context */
async function getOriginalAppointment(
  tenantId: string,
  appointmentId: string,
): Promise<AppointmentRecord> {
  const { getHospitalTenantContext } = await import("@healthai/database");
  const { db } = await getHospitalTenantContext(tenantId);
  const appointment = await db.appointment.findFirst({
    where: { id: appointmentId, tenantId },
  });
  if (!appointment) {
    const { appointmentNotFoundError } = await import("./scheduling.errors");
    throw appointmentNotFoundError(appointmentId);
  }
  return appointment as unknown as AppointmentRecord;
}
