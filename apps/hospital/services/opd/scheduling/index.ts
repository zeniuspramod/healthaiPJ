/**
 * OPD Scheduling — Barrel Export
 * Location: apps/hospital/services/opd/scheduling/index.ts
 *
 * Exports client-safe code only: contracts (schemas, types, validators)
 * and errors (error class, type guard, factory functions).
 * Repository, service, and helpers are server-only and must NOT be
 * re-exported here.
 *
 * @module OpdScheduling
 */

// Contracts — schemas, types, validators
export {
  configureOpdShiftSchema,
  bookAppointmentSchema,
  slotResponseSchema,
  validateConfigureOpdShift,
  validateBookAppointment,
  CONSULTATION_TYPES,
  SLOT_STATUSES,
  DEFAULT_CONSULTATION_DURATION,
  DEFAULT_BUFFER_TIME,
} from "./scheduling.contract";

export type {
  ConfigureOpdShift,
  BookAppointment,
  SlotResponse,
} from "./scheduling.contract";

// Errors — error class, type guard, factory functions
export {
  OpdSchedulingError,
  OpdSchedulingErrorCodes,
  OpdSchedulingErrorMessages,
  isOpdSchedulingError,
  slotFullError,
  shiftNotFoundError,
  invalidRescheduleError,
  appointmentNotFoundError,
  schedulingDatabaseError,
} from "./scheduling.errors";

export type { OpdSchedulingErrorCode } from "./scheduling.errors";
