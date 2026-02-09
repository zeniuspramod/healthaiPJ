/**
 * Scheduling Contract
 *
 * Zod schemas, TypeScript types, and validation helpers for OPD
 * Appointment Scheduling. Covers shift configuration with OPD fields,
 * available slot responses, and appointment booking requests.
 *
 * @module SchedulingContract
 */

import { z } from "zod";

// =============================================================================
// CONSTANTS
// =============================================================================

/** Minimum consultation duration in minutes */
export const MIN_CONSULTATION_DURATION = 5;

/** Maximum consultation duration in minutes */
export const MAX_CONSULTATION_DURATION = 120;

/** Default consultation duration in minutes */
export const DEFAULT_CONSULTATION_DURATION = 30;

/** Minimum patients per shift */
export const MIN_PATIENTS_PER_SLOT = 1;

/** Maximum patients per shift */
export const MAX_PATIENTS_PER_SLOT = 100;

/** Minimum buffer time between patients in minutes */
export const MIN_BUFFER_TIME = 0;

/** Maximum buffer time between patients in minutes */
export const MAX_BUFFER_TIME = 30;

/** Default buffer time between patients in minutes */
export const DEFAULT_BUFFER_TIME = 0;

/** Maximum character length for reason for visit */
export const MAX_REASON_FOR_VISIT_LENGTH = 500;

/** HH:MM time format regex */
const TIME_FORMAT_REGEX = /^\d{2}:\d{2}$/;

/** Valid consultation types for OPD booking */
export const CONSULTATION_TYPES = [
  "opd",
  "follow_up",
  "emergency",
  "teleconsult",
] as const;

/** Valid slot availability statuses */
export const SLOT_STATUSES = [
  "available",
  "partially_booked",
  "fully_booked",
] as const;

// =============================================================================
// REQUEST SCHEMAS
// =============================================================================

/**
 * OPD shift configuration schema
 *
 * Extends an existing Shift with OPD scheduling fields. The shiftId
 * references a Shift from staff-hr schema. Consultation duration, max
 * patients, and buffer time control slot generation. Optional break
 * window excludes a time range from available slots.
 *
 * @schema
 */
export const configureOpdShiftSchema = z.object({
  /** Existing Shift record ID */
  shiftId: z.string().min(1, "Shift ID is required"),
  /** Minutes per patient consultation */
  consultationDuration: z
    .number()
    .int("Must be a whole number")
    .min(MIN_CONSULTATION_DURATION)
    .max(MAX_CONSULTATION_DURATION)
    .default(DEFAULT_CONSULTATION_DURATION),
  /** Maximum patients allowed during this shift */
  maxPatients: z
    .number()
    .int("Must be a whole number")
    .min(MIN_PATIENTS_PER_SLOT)
    .max(MAX_PATIENTS_PER_SLOT),
  /** Buffer minutes between consecutive patients */
  bufferTime: z
    .number()
    .int("Must be a whole number")
    .min(MIN_BUFFER_TIME)
    .max(MAX_BUFFER_TIME)
    .default(DEFAULT_BUFFER_TIME),
  /** Break start time in HH:MM format */
  breakStartTime: z
    .string()
    .regex(TIME_FORMAT_REGEX, "Must be in HH:MM format")
    .optional(),
  /** Break end time in HH:MM format */
  breakEndTime: z
    .string()
    .regex(TIME_FORMAT_REGEX, "Must be in HH:MM format")
    .optional(),
});

export type ConfigureOpdShift = z.infer<typeof configureOpdShiftSchema>;

/**
 * Book appointment request schema
 *
 * Creates an Appointment in an available slot. The Scheduling Service
 * validates slot availability before creating the record and marks
 * the confirmation flag for notification dispatch.
 *
 * @schema
 */
export const bookAppointmentSchema = z.object({
  /** Patient ID to book for */
  patientId: z.string().min(1, "Patient ID is required"),
  /** Provider (doctor) ID */
  providerId: z.string().min(1, "Provider ID is required"),
  /** Appointment date (coerced from string) */
  appointmentDate: z.coerce.date(),
  /** Start time in HH:MM format */
  startTime: z.string().regex(TIME_FORMAT_REGEX, "Must be in HH:MM format"),
  /** Consultation type */
  consultationType: z.enum(CONSULTATION_TYPES).default("opd"),
  /** Optional reason for the visit */
  reasonForVisit: z.string().max(MAX_REASON_FOR_VISIT_LENGTH).optional(),
});

export type BookAppointment = z.infer<typeof bookAppointmentSchema>;

// =============================================================================
// RESPONSE SCHEMAS
// =============================================================================

/**
 * Available slot response schema
 *
 * Represents a time slot for a provider on a given date. Computed from
 * Shift time range, consultation duration, max patients, and existing
 * Appointments. Status reflects the booking ratio.
 *
 * @schema
 */
export const slotResponseSchema = z.object({
  /** Date of the slot */
  date: z.date(),
  /** Slot start time in HH:MM format */
  startTime: z.string(),
  /** Slot end time in HH:MM format */
  endTime: z.string(),
  /** Provider (doctor) ID */
  providerId: z.string(),
  /** Provider display name */
  providerName: z.string(),
  /** Department ID (null if unassigned) */
  departmentId: z.string().nullable(),
  /** Total appointment capacity */
  totalSlots: z.number(),
  /** Number of booked appointments */
  bookedSlots: z.number(),
  /** Remaining available appointments */
  availableSlots: z.number(),
  /** Slot booking status */
  status: z.enum(SLOT_STATUSES),
});

export type SlotResponse = z.infer<typeof slotResponseSchema>;

// =============================================================================
// VALIDATION HELPERS
// =============================================================================

/**
 * Validates OPD shift configuration input
 *
 * @param data - Raw input to validate
 * @returns Parsed and validated configuration
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const config = validateConfigureOpdShift({
 *   shiftId: 'shift_abc',
 *   consultationDuration: 20,
 *   maxPatients: 30,
 * })
 * ```
 */
export function validateConfigureOpdShift(data: unknown): ConfigureOpdShift {
  return configureOpdShiftSchema.parse(data);
}

/**
 * Validates book appointment input
 *
 * @param data - Raw input to validate
 * @returns Parsed and validated booking request
 * @throws {ZodError} If validation fails
 *
 * @example
 * ```typescript
 * const booking = validateBookAppointment({
 *   patientId: 'pat_456',
 *   providerId: 'doc_789',
 *   appointmentDate: '2025-03-15',
 *   startTime: '10:30',
 * })
 * ```
 */
export function validateBookAppointment(data: unknown): BookAppointment {
  return bookAppointmentSchema.parse(data);
}
