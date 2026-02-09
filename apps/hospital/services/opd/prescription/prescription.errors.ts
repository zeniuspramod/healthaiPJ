/**
 * OPD Prescription Errors
 * Location: apps/hospital/services/opd/prescription/prescription.errors.ts
 *
 * Standardized error codes, messages, and error class for the OPD Prescription domain.
 * Follows DISHA compliance: no PII in error messages.
 *
 * Error Code Pattern: HOSP_OPD_RX_{CATEGORY}_{SPECIFIC}
 *
 * Categories:
 * - VAL_  (400): Validation errors
 * - NF_   (404): Not found errors
 * - CONF_ (409): Conflict errors
 * - BIZ_  (422): Business rule violations
 * - AUTH_ (403): Authorization errors
 * - SYS_  (500): System errors
 *
 * @module OpdPrescriptionErrors
 */

// =============================================================================
// ERROR CODES
// =============================================================================

export const OpdPrescriptionErrorCodes = {
  // Validation (400)
  VAL_INVALID_INPUT: "HOSP_OPD_RX_VAL_INVALID_INPUT",
  VAL_MISSING_FIELDS: "HOSP_OPD_RX_VAL_MISSING_FIELDS",

  // Not Found (404)
  NF_PRESCRIPTION_NOT_FOUND: "HOSP_OPD_RX_NF_PRESCRIPTION_NOT_FOUND",
  NF_APPOINTMENT_NOT_FOUND: "HOSP_OPD_RX_NF_APPOINTMENT_NOT_FOUND",
  NF_MEDICATION_NOT_FOUND: "HOSP_OPD_RX_NF_MEDICATION_NOT_FOUND",

  // Conflict (409)
  CONF_ALREADY_DISPENSED: "HOSP_OPD_RX_CONF_ALREADY_DISPENSED",

  // Business (422)
  BIZ_SEVERE_INTERACTION: "HOSP_OPD_RX_BIZ_SEVERE_INTERACTION",
  BIZ_SCHEDULE_VIOLATION: "HOSP_OPD_RX_BIZ_SCHEDULE_VIOLATION",
  BIZ_INVALID_STATUS: "HOSP_OPD_RX_BIZ_INVALID_STATUS",

  // Authorization (403)
  AUTH_PERMISSION_DENIED: "HOSP_OPD_RX_AUTH_PERMISSION_DENIED",

  // System (500)
  SYS_DATABASE_ERROR: "HOSP_OPD_RX_SYS_DATABASE_ERROR",
} as const;

export type OpdPrescriptionErrorCode =
  (typeof OpdPrescriptionErrorCodes)[keyof typeof OpdPrescriptionErrorCodes];

// =============================================================================
// ERROR MESSAGES (NO PII — DISHA Compliance)
// =============================================================================

export const OpdPrescriptionErrorMessages: Record<
  OpdPrescriptionErrorCode,
  string
> = {
  [OpdPrescriptionErrorCodes.VAL_INVALID_INPUT]:
    "Invalid prescription input provided",
  [OpdPrescriptionErrorCodes.VAL_MISSING_FIELDS]:
    "Prescription is missing required fields",
  [OpdPrescriptionErrorCodes.NF_PRESCRIPTION_NOT_FOUND]:
    "Prescription not found",
  [OpdPrescriptionErrorCodes.NF_APPOINTMENT_NOT_FOUND]: "Appointment not found",
  [OpdPrescriptionErrorCodes.NF_MEDICATION_NOT_FOUND]: "Medication not found",
  [OpdPrescriptionErrorCodes.CONF_ALREADY_DISPENSED]:
    "Prescription has already been dispensed",
  [OpdPrescriptionErrorCodes.BIZ_SEVERE_INTERACTION]:
    "Severe drug interaction detected — prescription cannot be saved without review",
  [OpdPrescriptionErrorCodes.BIZ_SCHEDULE_VIOLATION]:
    "Provider lacks required credentials for this drug schedule",
  [OpdPrescriptionErrorCodes.BIZ_INVALID_STATUS]:
    "Prescription is not in a valid status for this operation",
  [OpdPrescriptionErrorCodes.AUTH_PERMISSION_DENIED]:
    "Permission denied for prescription operation",
  [OpdPrescriptionErrorCodes.SYS_DATABASE_ERROR]:
    "Prescription database operation failed",
};

// =============================================================================
// ERROR CLASS
// =============================================================================

/**
 * OPD Prescription domain error class
 *
 * Provides structured error information with HTTP status code derivation,
 * standard API response formatting, and optional detail metadata.
 *
 * @extends {Error}
 *
 * @example
 * ```typescript
 * throw new OpdPrescriptionError(
 *   OpdPrescriptionErrorCodes.BIZ_SEVERE_INTERACTION,
 *   'Severe interaction between Drug A and Drug B'
 * )
 * ```
 */
export class OpdPrescriptionError extends Error {
  public readonly code: OpdPrescriptionErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;
  public readonly timestamp: Date;

  /**
   * Creates a new OpdPrescriptionError instance
   *
   * @param code - Structured error code from OpdPrescriptionErrorCodes
   * @param message - Human-readable message (defaults to code's standard message)
   * @param details - Optional metadata for debugging (no PII)
   */
  constructor(
    code: OpdPrescriptionErrorCode,
    message?: string,
    details?: Record<string, unknown>,
  ) {
    super(message || OpdPrescriptionErrorMessages[code]);
    this.name = "OpdPrescriptionError";
    this.code = code;
    this.statusCode = OpdPrescriptionError.deriveStatusCode(code);
    this.details = details;
    this.timestamp = new Date();
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Derives HTTP status code from the error code prefix
   *
   * @param code - OPD Prescription error code
   * @returns HTTP status code
   */
  private static deriveStatusCode(code: OpdPrescriptionErrorCode): number {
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
      code: OpdPrescriptionErrorCode;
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
 * Creates a prescription-not-found error
 *
 * @param prescriptionId - Prescription ID that was not found (safe — not PII)
 * @returns OpdPrescriptionError with NF_PRESCRIPTION_NOT_FOUND code
 */
export function prescriptionNotFoundError(
  prescriptionId?: string,
): OpdPrescriptionError {
  return new OpdPrescriptionError(
    OpdPrescriptionErrorCodes.NF_PRESCRIPTION_NOT_FOUND,
    "Prescription not found",
    prescriptionId ? { prescriptionId } : undefined,
  );
}

/**
 * Creates an appointment-not-found error for prescription context
 *
 * @param appointmentId - Appointment ID that was not found (safe — not PII)
 * @returns OpdPrescriptionError with NF_APPOINTMENT_NOT_FOUND code
 */
export function rxAppointmentNotFoundError(
  appointmentId?: string,
): OpdPrescriptionError {
  return new OpdPrescriptionError(
    OpdPrescriptionErrorCodes.NF_APPOINTMENT_NOT_FOUND,
    "Appointment not found",
    appointmentId ? { appointmentId } : undefined,
  );
}

/**
 * Creates a missing-fields validation error listing the missing fields
 *
 * @param missingFields - Array of field names that are missing
 * @returns OpdPrescriptionError with VAL_MISSING_FIELDS code
 */
export function missingFieldsError(
  missingFields: string[],
): OpdPrescriptionError {
  return new OpdPrescriptionError(
    OpdPrescriptionErrorCodes.VAL_MISSING_FIELDS,
    "Prescription is missing required fields",
    { missingFields },
  );
}

/**
 * Creates a severe-interaction business error
 *
 * @param interactionCount - Number of severe interactions detected
 * @returns OpdPrescriptionError with BIZ_SEVERE_INTERACTION code
 */
export function severeInteractionError(
  interactionCount?: number,
): OpdPrescriptionError {
  return new OpdPrescriptionError(
    OpdPrescriptionErrorCodes.BIZ_SEVERE_INTERACTION,
    "Severe drug interaction detected — prescription cannot be saved without review",
    interactionCount ? { interactionCount } : undefined,
  );
}

/**
 * Creates a drug-schedule-violation business error
 *
 * @param drugSchedule - The drug schedule that requires credentials (H, H1, X)
 * @returns OpdPrescriptionError with BIZ_SCHEDULE_VIOLATION code
 */
export function scheduleViolationError(
  drugSchedule?: string,
): OpdPrescriptionError {
  return new OpdPrescriptionError(
    OpdPrescriptionErrorCodes.BIZ_SCHEDULE_VIOLATION,
    "Provider lacks required credentials for this drug schedule",
    drugSchedule ? { drugSchedule } : undefined,
  );
}

/**
 * Creates a database error for the prescription context
 *
 * @param operation - The database operation that failed
 * @returns OpdPrescriptionError with SYS_DATABASE_ERROR code
 */
export function prescriptionDatabaseError(
  operation?: string,
): OpdPrescriptionError {
  return new OpdPrescriptionError(
    OpdPrescriptionErrorCodes.SYS_DATABASE_ERROR,
    "Prescription database operation failed",
    operation ? { operation } : undefined,
  );
}

// =============================================================================
// TYPE GUARD
// =============================================================================

/**
 * Checks if an unknown error is an OpdPrescriptionError instance
 *
 * @param error - Unknown error to check
 * @returns True if the error is an OpdPrescriptionError
 *
 * @example
 * ```typescript
 * try { ... } catch (err) {
 *   if (isOpdPrescriptionError(err)) {
 *     return NextResponse.json(err.toResponse(), { status: err.statusCode })
 *   }
 * }
 * ```
 */
export function isOpdPrescriptionError(
  error: unknown,
): error is OpdPrescriptionError {
  return error instanceof OpdPrescriptionError;
}
