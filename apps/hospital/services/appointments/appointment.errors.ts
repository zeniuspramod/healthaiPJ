/**
 * Appointment Errors
 * Location: apps/hospital/services/appointments/appointment.errors.ts
 *
 * Standardized error codes, messages, and error class for the Appointment domain.
 * Follows DISHA compliance: no PII in error messages.
 *
 * Error Code Pattern: HOSP_APPOINTMENT_{CATEGORY}_{SPECIFIC}
 *
 * Categories:
 * - VAL_  (400): Validation errors
 * - NF_   (404): Not found errors
 * - CONF_ (409): Conflict errors
 * - BIZ_  (422): Business rule violations
 * - AUTH_ (403): Authorization errors
 * - SYS_  (500): System errors
 *
 * @module AppointmentErrors
 */

// =============================================================================
// ERROR CODES
// =============================================================================

export const AppointmentErrorCodes = {
  // Validation (400)
  VAL_INVALID_INPUT: "HOSP_APPOINTMENT_VAL_INVALID_INPUT",

  // Not Found (404)
  NF_NOT_FOUND: "HOSP_APPOINTMENT_NF_NOT_FOUND",
  NF_PATIENT_NOT_FOUND: "HOSP_APPOINTMENT_NF_PATIENT_NOT_FOUND",

  // Conflict (409)
  CONF_ALREADY_CHECKED_IN: "HOSP_APPOINTMENT_CONF_ALREADY_CHECKED_IN",

  // Business (422)
  BIZ_INVALID_STATUS_TRANSITION:
    "HOSP_APPOINTMENT_BIZ_INVALID_STATUS_TRANSITION",

  // Authorization (403)
  AUTH_PERMISSION_DENIED: "HOSP_APPOINTMENT_AUTH_PERMISSION_DENIED",

  // System (500)
  SYS_DATABASE_ERROR: "HOSP_APPOINTMENT_SYS_DATABASE_ERROR",
  SYS_PDF_GENERATION_FAILED: "HOSP_APPOINTMENT_SYS_PDF_GENERATION_FAILED",
} as const;

export type AppointmentErrorCode =
  (typeof AppointmentErrorCodes)[keyof typeof AppointmentErrorCodes];

// =============================================================================
// ERROR MESSAGES (NO PII — DISHA Compliance)
// =============================================================================

export const AppointmentErrorMessages: Record<AppointmentErrorCode, string> = {
  [AppointmentErrorCodes.VAL_INVALID_INPUT]: "Invalid input provided",
  [AppointmentErrorCodes.NF_NOT_FOUND]: "Appointment not found",
  [AppointmentErrorCodes.NF_PATIENT_NOT_FOUND]: "Patient not found",
  [AppointmentErrorCodes.CONF_ALREADY_CHECKED_IN]:
    "Patient is already checked in for this appointment",
  [AppointmentErrorCodes.BIZ_INVALID_STATUS_TRANSITION]:
    "Invalid appointment status transition",
  [AppointmentErrorCodes.AUTH_PERMISSION_DENIED]:
    "Permission denied for appointment operation",
  [AppointmentErrorCodes.SYS_DATABASE_ERROR]: "Database operation failed",
  [AppointmentErrorCodes.SYS_PDF_GENERATION_FAILED]:
    "Case file PDF generation failed",
};

// =============================================================================
// ERROR CLASS
// =============================================================================

/**
 * Appointment domain error class
 *
 * Provides structured error information with HTTP status code derivation,
 * standard API response formatting, and optional detail metadata.
 *
 * @extends {Error}
 *
 * @example
 * ```typescript
 * throw new AppointmentError(
 *   AppointmentErrorCodes.NF_NOT_FOUND,
 *   'Appointment not found'
 * )
 * ```
 */
export class AppointmentError extends Error {
  public readonly code: AppointmentErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;
  public readonly timestamp: Date;

  /**
   * Creates a new AppointmentError instance
   *
   * @param code - Structured error code from AppointmentErrorCodes
   * @param message - Human-readable message (defaults to code's standard message)
   * @param details - Optional metadata for debugging (no PII)
   */
  constructor(
    code: AppointmentErrorCode,
    message?: string,
    details?: Record<string, unknown>,
  ) {
    super(message || AppointmentErrorMessages[code]);
    this.name = "AppointmentError";
    this.code = code;
    this.statusCode = AppointmentError.deriveStatusCode(code);
    this.details = details;
    this.timestamp = new Date();
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Derives HTTP status code from the error code prefix
   *
   * @param code - Appointment error code
   * @returns HTTP status code
   */
  private static deriveStatusCode(code: AppointmentErrorCode): number {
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
      code: AppointmentErrorCode;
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
 * Creates an appointment-not-found error
 *
 * @param appointmentId - Appointment ID that was not found (safe — not PII)
 * @returns AppointmentError with NF_NOT_FOUND code
 */
export function appointmentNotFoundError(
  appointmentId?: string,
): AppointmentError {
  return new AppointmentError(
    AppointmentErrorCodes.NF_NOT_FOUND,
    "Appointment not found",
    appointmentId ? { appointmentId } : undefined,
  );
}

/**
 * Creates a patient-not-found error for the appointment context
 *
 * @param patientId - Patient ID that was not found (safe — not PII)
 * @returns AppointmentError with NF_PATIENT_NOT_FOUND code
 */
export function patientNotFoundError(patientId?: string): AppointmentError {
  return new AppointmentError(
    AppointmentErrorCodes.NF_PATIENT_NOT_FOUND,
    "Patient not found",
    patientId ? { patientId } : undefined,
  );
}

/**
 * Creates an already-checked-in conflict error
 *
 * @param appointmentId - Appointment ID that is already checked in
 * @returns AppointmentError with CONF_ALREADY_CHECKED_IN code
 */
export function alreadyCheckedInError(
  appointmentId?: string,
): AppointmentError {
  return new AppointmentError(
    AppointmentErrorCodes.CONF_ALREADY_CHECKED_IN,
    "Patient is already checked in for this appointment",
    appointmentId ? { appointmentId } : undefined,
  );
}

/**
 * Creates an invalid status transition error
 *
 * @param currentStatus - Current appointment status
 * @param targetStatus - Attempted target status
 * @returns AppointmentError with BIZ_INVALID_STATUS_TRANSITION code
 */
export function invalidStatusTransitionError(
  currentStatus?: string,
  targetStatus?: string,
): AppointmentError {
  return new AppointmentError(
    AppointmentErrorCodes.BIZ_INVALID_STATUS_TRANSITION,
    "Invalid appointment status transition",
    { currentStatus, targetStatus },
  );
}

/**
 * Creates a database error for the appointment context
 *
 * @param operation - The database operation that failed
 * @returns AppointmentError with SYS_DATABASE_ERROR code
 */
export function databaseError(operation?: string): AppointmentError {
  return new AppointmentError(
    AppointmentErrorCodes.SYS_DATABASE_ERROR,
    "Database operation failed",
    operation ? { operation } : undefined,
  );
}

/**
 * Creates a PDF generation failure error
 *
 * @param reason - Reason for PDF generation failure
 * @returns AppointmentError with SYS_PDF_GENERATION_FAILED code
 */
export function pdfGenerationFailedError(reason?: string): AppointmentError {
  return new AppointmentError(
    AppointmentErrorCodes.SYS_PDF_GENERATION_FAILED,
    "Case file PDF generation failed",
    reason ? { reason } : undefined,
  );
}

// =============================================================================
// TYPE GUARD
// =============================================================================

/**
 * Checks if an unknown error is an AppointmentError instance
 *
 * @param error - Unknown error to check
 * @returns True if the error is an AppointmentError
 *
 * @example
 * ```typescript
 * try { ... } catch (err) {
 *   if (isAppointmentError(err)) {
 *     return NextResponse.json(err.toResponse(), { status: err.statusCode })
 *   }
 * }
 * ```
 */
export function isAppointmentError(error: unknown): error is AppointmentError {
  return error instanceof AppointmentError;
}
