/**
 * OPD Scheduling Errors
 * Location: apps/hospital/services/opd/scheduling/scheduling.errors.ts
 *
 * Standardized error codes, messages, and error class for the OPD Scheduling
 * domain. Follows DISHA compliance: no PII in error messages.
 *
 * Error Code Pattern: HOSP_OPD_SCHED_{CATEGORY}_{SPECIFIC}
 *
 * Categories:
 * - VAL_  (400): Validation errors
 * - NF_   (404): Not found errors
 * - CONF_ (409): Conflict errors
 * - BIZ_  (422): Business rule violations
 * - AUTH_ (403): Authorization errors
 * - SYS_  (500): System errors
 *
 * @module OpdSchedulingErrors
 */

// =============================================================================
// ERROR CODES
// =============================================================================

export const OpdSchedulingErrorCodes = {
  // Validation (400)
  VAL_INVALID_INPUT: "HOSP_OPD_SCHED_VAL_INVALID_INPUT",

  // Not Found (404)
  NF_SHIFT_NOT_FOUND: "HOSP_OPD_SCHED_NF_SHIFT_NOT_FOUND",
  NF_APPOINTMENT_NOT_FOUND: "HOSP_OPD_SCHED_NF_APPOINTMENT_NOT_FOUND",

  // Conflict (409)
  CONF_SLOT_FULL: "HOSP_OPD_SCHED_CONF_SLOT_FULL",

  // Business (422)
  BIZ_INVALID_RESCHEDULE: "HOSP_OPD_SCHED_BIZ_INVALID_RESCHEDULE",
  BIZ_PAST_DATE: "HOSP_OPD_SCHED_BIZ_PAST_DATE",

  // Authorization (403)
  AUTH_PERMISSION_DENIED: "HOSP_OPD_SCHED_AUTH_PERMISSION_DENIED",

  // System (500)
  SYS_DATABASE_ERROR: "HOSP_OPD_SCHED_SYS_DATABASE_ERROR",
} as const;

export type OpdSchedulingErrorCode =
  (typeof OpdSchedulingErrorCodes)[keyof typeof OpdSchedulingErrorCodes];

// =============================================================================
// ERROR MESSAGES (NO PII — DISHA Compliance)
// =============================================================================

export const OpdSchedulingErrorMessages: Record<
  OpdSchedulingErrorCode,
  string
> = {
  [OpdSchedulingErrorCodes.VAL_INVALID_INPUT]:
    "Invalid scheduling input provided",
  [OpdSchedulingErrorCodes.NF_SHIFT_NOT_FOUND]: "Shift not found",
  [OpdSchedulingErrorCodes.NF_APPOINTMENT_NOT_FOUND]: "Appointment not found",
  [OpdSchedulingErrorCodes.CONF_SLOT_FULL]:
    "Slot is fully booked and cannot accept more appointments",
  [OpdSchedulingErrorCodes.BIZ_INVALID_RESCHEDULE]:
    "Invalid reschedule operation",
  [OpdSchedulingErrorCodes.BIZ_PAST_DATE]:
    "Cannot book an appointment in the past",
  [OpdSchedulingErrorCodes.AUTH_PERMISSION_DENIED]:
    "Permission denied for scheduling operation",
  [OpdSchedulingErrorCodes.SYS_DATABASE_ERROR]:
    "Scheduling database operation failed",
};

// =============================================================================
// ERROR CLASS
// =============================================================================

/**
 * OPD Scheduling domain error class
 *
 * Provides structured error information with HTTP status code derivation,
 * standard API response formatting, and optional detail metadata.
 *
 * @extends {Error}
 *
 * @example
 * ```typescript
 * throw new OpdSchedulingError(
 *   OpdSchedulingErrorCodes.CONF_SLOT_FULL,
 *   'Slot is fully booked and cannot accept more appointments'
 * )
 * ```
 */
export class OpdSchedulingError extends Error {
  public readonly code: OpdSchedulingErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;
  public readonly timestamp: Date;

  /**
   * Creates a new OpdSchedulingError instance
   *
   * @param code - Structured error code from OpdSchedulingErrorCodes
   * @param message - Human-readable message (defaults to code's standard message)
   * @param details - Optional metadata for debugging (no PII)
   */
  constructor(
    code: OpdSchedulingErrorCode,
    message?: string,
    details?: Record<string, unknown>,
  ) {
    super(message || OpdSchedulingErrorMessages[code]);
    this.name = "OpdSchedulingError";
    this.code = code;
    this.statusCode = OpdSchedulingError.deriveStatusCode(code);
    this.details = details;
    this.timestamp = new Date();
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Derives HTTP status code from the error code prefix
   *
   * @param code - OPD Scheduling error code
   * @returns HTTP status code
   */
  private static deriveStatusCode(code: OpdSchedulingErrorCode): number {
    if (code.includes("_VAL_")) return 400;
    if (code.includes("_NF_")) return 404;
    if (code.includes("_CONF_")) return 409;
    if (code.includes("_BIZ_")) return 422;
    if (code.includes("_AUTH_")) return 403;
    return 500;
  }

  /**
   * Converts the error to a standard API response format
   *
   * @returns Structured error response object
   */
  toResponse(): {
    success: false;
    error: {
      code: OpdSchedulingErrorCode;
      message: string;
      details?: Record<string, unknown>;
      timestamp: string;
    };
  } {
    return {
      success: false,
      error: {
        code: this.code,
        message: this.message,
        details: this.details,
        timestamp: this.timestamp.toISOString(),
      },
    };
  }
}

// =============================================================================
// FACTORY FUNCTIONS
// =============================================================================

/**
 * Creates a slot-full conflict error
 *
 * @param slotInfo - Optional slot identification info (safe — not PII)
 * @returns OpdSchedulingError with CONF_SLOT_FULL code
 *
 * @example
 * ```typescript
 * throw slotFullError({ date: '2026-03-15', startTime: '09:00' })
 * ```
 */
export function slotFullError(
  slotInfo?: Record<string, unknown>,
): OpdSchedulingError {
  return new OpdSchedulingError(
    OpdSchedulingErrorCodes.CONF_SLOT_FULL,
    "Slot is fully booked and cannot accept more appointments",
    slotInfo,
  );
}

/**
 * Creates a shift-not-found error
 *
 * @param shiftId - Shift ID that was not found (safe — not PII)
 * @returns OpdSchedulingError with NF_SHIFT_NOT_FOUND code
 *
 * @example
 * ```typescript
 * throw shiftNotFoundError('shift_abc123')
 * ```
 */
export function shiftNotFoundError(shiftId?: string): OpdSchedulingError {
  return new OpdSchedulingError(
    OpdSchedulingErrorCodes.NF_SHIFT_NOT_FOUND,
    "Shift not found",
    shiftId ? { shiftId } : undefined,
  );
}

/**
 * Creates an invalid-reschedule business error
 *
 * @param reason - Reason the reschedule is invalid (safe — not PII)
 * @returns OpdSchedulingError with BIZ_INVALID_RESCHEDULE code
 *
 * @example
 * ```typescript
 * throw invalidRescheduleError('Appointment is already cancelled')
 * ```
 */
export function invalidRescheduleError(reason?: string): OpdSchedulingError {
  return new OpdSchedulingError(
    OpdSchedulingErrorCodes.BIZ_INVALID_RESCHEDULE,
    "Invalid reschedule operation",
    reason ? { reason } : undefined,
  );
}

/**
 * Creates an appointment-not-found error for the scheduling context
 *
 * @param appointmentId - Appointment ID that was not found (safe — not PII)
 * @returns OpdSchedulingError with NF_APPOINTMENT_NOT_FOUND code
 *
 * @example
 * ```typescript
 * throw appointmentNotFoundError('appt_xyz789')
 * ```
 */
export function appointmentNotFoundError(
  appointmentId?: string,
): OpdSchedulingError {
  return new OpdSchedulingError(
    OpdSchedulingErrorCodes.NF_APPOINTMENT_NOT_FOUND,
    "Appointment not found",
    appointmentId ? { appointmentId } : undefined,
  );
}

/**
 * Creates a database error for the scheduling context
 *
 * @param operation - The database operation that failed
 * @returns OpdSchedulingError with SYS_DATABASE_ERROR code
 *
 * @example
 * ```typescript
 * throw schedulingDatabaseError('bookAppointment')
 * ```
 */
export function schedulingDatabaseError(
  operation?: string,
): OpdSchedulingError {
  return new OpdSchedulingError(
    OpdSchedulingErrorCodes.SYS_DATABASE_ERROR,
    "Scheduling database operation failed",
    operation ? { operation } : undefined,
  );
}

// =============================================================================
// TYPE GUARD
// =============================================================================

/**
 * Checks if an unknown error is an OpdSchedulingError instance
 *
 * @param error - Unknown error to check
 * @returns True if the error is an OpdSchedulingError
 *
 * @example
 * ```typescript
 * try { ... } catch (err) {
 *   if (isOpdSchedulingError(err)) {
 *     return NextResponse.json(err.toResponse(), { status: err.statusCode })
 *   }
 * }
 * ```
 */
export function isOpdSchedulingError(
  error: unknown,
): error is OpdSchedulingError {
  return error instanceof OpdSchedulingError;
}
