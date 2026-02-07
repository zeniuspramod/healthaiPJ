/**
 * OPD Vitals Errors
 * Location: apps/hospital/services/opd/vitals/vitals.errors.ts
 *
 * Standardized error codes, messages, and error class for the OPD Vitals domain.
 * Follows DISHA compliance: no PII in error messages.
 *
 * Error Code Pattern: HOSP_OPD_VITALS_{CATEGORY}_{SPECIFIC}
 *
 * Categories:
 * - VAL_  (400): Validation errors
 * - NF_   (404): Not found errors
 * - CONF_ (409): Conflict errors
 * - BIZ_  (422): Business rule violations
 * - AUTH_ (403): Authorization errors
 * - SYS_  (500): System errors
 *
 * @module OpdVitalsErrors
 */

// =============================================================================
// ERROR CODES
// =============================================================================

export const OpdVitalsErrorCodes = {
  // Validation (400)
  VAL_INVALID_INPUT: "HOSP_OPD_VITALS_VAL_INVALID_INPUT",
  VAL_OUT_OF_RANGE: "HOSP_OPD_VITALS_VAL_OUT_OF_RANGE",

  // Not Found (404)
  NF_PATIENT_NOT_FOUND: "HOSP_OPD_VITALS_NF_PATIENT_NOT_FOUND",
  NF_APPOINTMENT_NOT_FOUND: "HOSP_OPD_VITALS_NF_APPOINTMENT_NOT_FOUND",
  NF_VITAL_NOT_FOUND: "HOSP_OPD_VITALS_NF_VITAL_NOT_FOUND",

  // Conflict (409)
  CONF_ALREADY_RECORDED: "HOSP_OPD_VITALS_CONF_ALREADY_RECORDED",

  // Business (422)
  BIZ_INVALID_VITALS: "HOSP_OPD_VITALS_BIZ_INVALID_VITALS",

  // Authorization (403)
  AUTH_PERMISSION_DENIED: "HOSP_OPD_VITALS_AUTH_PERMISSION_DENIED",

  // System (500)
  SYS_DATABASE_ERROR: "HOSP_OPD_VITALS_SYS_DATABASE_ERROR",
} as const;

export type OpdVitalsErrorCode =
  (typeof OpdVitalsErrorCodes)[keyof typeof OpdVitalsErrorCodes];

// =============================================================================
// ERROR MESSAGES (NO PII — DISHA Compliance)
// =============================================================================

export const OpdVitalsErrorMessages: Record<OpdVitalsErrorCode, string> = {
  [OpdVitalsErrorCodes.VAL_INVALID_INPUT]: "Invalid vitals input provided",
  [OpdVitalsErrorCodes.VAL_OUT_OF_RANGE]:
    "Vital sign value is outside the acceptable range",
  [OpdVitalsErrorCodes.NF_PATIENT_NOT_FOUND]: "Patient not found",
  [OpdVitalsErrorCodes.NF_APPOINTMENT_NOT_FOUND]: "Appointment not found",
  [OpdVitalsErrorCodes.NF_VITAL_NOT_FOUND]: "Vital record not found",
  [OpdVitalsErrorCodes.CONF_ALREADY_RECORDED]:
    "Vitals have already been recorded for this appointment",
  [OpdVitalsErrorCodes.BIZ_INVALID_VITALS]:
    "Vitals data does not meet business requirements",
  [OpdVitalsErrorCodes.AUTH_PERMISSION_DENIED]:
    "Permission denied for vitals operation",
  [OpdVitalsErrorCodes.SYS_DATABASE_ERROR]: "Vitals database operation failed",
};

// =============================================================================
// ERROR CLASS
// =============================================================================

/**
 * OPD Vitals domain error class
 *
 * Provides structured error information with HTTP status code derivation,
 * standard API response formatting, and optional detail metadata.
 *
 * @extends {Error}
 *
 * @example
 * ```typescript
 * throw new OpdVitalsError(
 *   OpdVitalsErrorCodes.NF_PATIENT_NOT_FOUND,
 *   'Patient not found'
 * )
 * ```
 */
export class OpdVitalsError extends Error {
  public readonly code: OpdVitalsErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;
  public readonly timestamp: Date;

  /**
   * Creates a new OpdVitalsError instance
   *
   * @param code - Structured error code from OpdVitalsErrorCodes
   * @param message - Human-readable message (defaults to code's standard message)
   * @param details - Optional metadata for debugging (no PII)
   */
  constructor(
    code: OpdVitalsErrorCode,
    message?: string,
    details?: Record<string, unknown>,
  ) {
    super(message || OpdVitalsErrorMessages[code]);
    this.name = "OpdVitalsError";
    this.code = code;
    this.statusCode = OpdVitalsError.deriveStatusCode(code);
    this.details = details;
    this.timestamp = new Date();
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Derives HTTP status code from the error code prefix
   *
   * @param code - OPD Vitals error code
   * @returns HTTP status code
   */
  private static deriveStatusCode(code: OpdVitalsErrorCode): number {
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
      code: OpdVitalsErrorCode;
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
 * Creates a patient-not-found error
 *
 * @param patientId - Patient ID that was not found (safe — not PII)
 * @returns OpdVitalsError with NF_PATIENT_NOT_FOUND code
 */
export function patientNotFoundError(patientId?: string): OpdVitalsError {
  return new OpdVitalsError(
    OpdVitalsErrorCodes.NF_PATIENT_NOT_FOUND,
    "Patient not found",
    patientId ? { patientId } : undefined,
  );
}

/**
 * Creates an appointment-not-found error
 *
 * @param appointmentId - Appointment ID that was not found (safe — not PII)
 * @returns OpdVitalsError with NF_APPOINTMENT_NOT_FOUND code
 */
export function appointmentNotFoundError(
  appointmentId?: string,
): OpdVitalsError {
  return new OpdVitalsError(
    OpdVitalsErrorCodes.NF_APPOINTMENT_NOT_FOUND,
    "Appointment not found",
    appointmentId ? { appointmentId } : undefined,
  );
}

/**
 * Creates a vital-value-out-of-range error
 *
 * @param vitalName - Name of the vital sign that is out of range
 * @param value - The out-of-range value
 * @returns OpdVitalsError with VAL_OUT_OF_RANGE code
 */
export function vitalOutOfRangeError(
  vitalName?: string,
  value?: number,
): OpdVitalsError {
  return new OpdVitalsError(
    OpdVitalsErrorCodes.VAL_OUT_OF_RANGE,
    "Vital sign value is outside the acceptable range",
    { vitalName, value },
  );
}

/**
 * Creates a database error for the vitals context
 *
 * @param operation - The database operation that failed
 * @returns OpdVitalsError with SYS_DATABASE_ERROR code
 */
export function vitalsDatabaseError(operation?: string): OpdVitalsError {
  return new OpdVitalsError(
    OpdVitalsErrorCodes.SYS_DATABASE_ERROR,
    "Vitals database operation failed",
    operation ? { operation } : undefined,
  );
}

// =============================================================================
// TYPE GUARD
// =============================================================================

/**
 * Checks if an unknown error is an OpdVitalsError instance
 *
 * @param error - Unknown error to check
 * @returns True if the error is an OpdVitalsError
 *
 * @example
 * ```typescript
 * try { ... } catch (err) {
 *   if (isOpdVitalsError(err)) {
 *     return NextResponse.json(err.toResponse(), { status: err.statusCode })
 *   }
 * }
 * ```
 */
export function isOpdVitalsError(error: unknown): error is OpdVitalsError {
  return error instanceof OpdVitalsError;
}
