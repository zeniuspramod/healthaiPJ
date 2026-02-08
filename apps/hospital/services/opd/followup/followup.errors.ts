/**
 * OPD Follow-Up Errors
 * Location: apps/hospital/services/opd/followup/followup.errors.ts
 *
 * Standardized error codes, messages, and error class for the OPD Follow-Up domain.
 * Follows DISHA compliance: no PII in error messages.
 *
 * Error Code Pattern: HOSP_OPD_FOLLOWUP_{CATEGORY}_{SPECIFIC}
 *
 * Categories:
 * - VAL_  (400): Validation errors
 * - NF_   (404): Not found errors
 * - CONF_ (409): Conflict errors
 * - BIZ_  (422): Business rule violations
 * - AUTH_ (403): Authorization errors
 * - SYS_  (500): System errors
 *
 * @module OpdFollowUpErrors
 */

// =============================================================================
// ERROR CODES
// =============================================================================

export const OpdFollowUpErrorCodes = {
  // Validation (400)
  VAL_INVALID_INPUT: "HOSP_OPD_FOLLOWUP_VAL_INVALID_INPUT",

  // Not Found (404)
  NF_APPOINTMENT_NOT_FOUND: "HOSP_OPD_FOLLOWUP_NF_APPOINTMENT_NOT_FOUND",
  NF_CONSULTATION_NOT_FOUND: "HOSP_OPD_FOLLOWUP_NF_CONSULTATION_NOT_FOUND",

  // Conflict (409)
  CONF_ALREADY_HAS_FOLLOWUP: "HOSP_OPD_FOLLOWUP_CONF_ALREADY_HAS_FOLLOWUP",

  // Business (422)
  BIZ_INVALID_FOLLOWUP_DATE: "HOSP_OPD_FOLLOWUP_BIZ_INVALID_FOLLOWUP_DATE",

  // Authorization (403)
  AUTH_PERMISSION_DENIED: "HOSP_OPD_FOLLOWUP_AUTH_PERMISSION_DENIED",

  // System (500)
  SYS_DATABASE_ERROR: "HOSP_OPD_FOLLOWUP_SYS_DATABASE_ERROR",
} as const;

export type OpdFollowUpErrorCode =
  (typeof OpdFollowUpErrorCodes)[keyof typeof OpdFollowUpErrorCodes];

// =============================================================================
// ERROR MESSAGES (NO PII — DISHA Compliance)
// =============================================================================

export const OpdFollowUpErrorMessages: Record<OpdFollowUpErrorCode, string> = {
  [OpdFollowUpErrorCodes.VAL_INVALID_INPUT]: "Invalid follow-up input provided",
  [OpdFollowUpErrorCodes.NF_APPOINTMENT_NOT_FOUND]: "Appointment not found",
  [OpdFollowUpErrorCodes.NF_CONSULTATION_NOT_FOUND]: "Consultation not found",
  [OpdFollowUpErrorCodes.CONF_ALREADY_HAS_FOLLOWUP]:
    "Appointment already has a scheduled follow-up",
  [OpdFollowUpErrorCodes.BIZ_INVALID_FOLLOWUP_DATE]:
    "Follow-up date is invalid",
  [OpdFollowUpErrorCodes.AUTH_PERMISSION_DENIED]:
    "Permission denied for follow-up operation",
  [OpdFollowUpErrorCodes.SYS_DATABASE_ERROR]:
    "Follow-up database operation failed",
};

// =============================================================================
// ERROR CLASS
// =============================================================================

/**
 * OPD Follow-Up domain error class
 *
 * Provides structured error information with HTTP status code derivation,
 * standard API response formatting, and optional detail metadata.
 *
 * @extends {Error}
 *
 * @example
 * ```typescript
 * throw new OpdFollowUpError(
 *   OpdFollowUpErrorCodes.NF_APPOINTMENT_NOT_FOUND,
 *   'Appointment not found'
 * )
 * ```
 */
export class OpdFollowUpError extends Error {
  public readonly code: OpdFollowUpErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;
  public readonly timestamp: Date;

  /**
   * Creates a new OpdFollowUpError instance
   *
   * @param code - Structured error code from OpdFollowUpErrorCodes
   * @param message - Human-readable message (defaults to code's standard message)
   * @param details - Optional metadata for debugging (no PII)
   */
  constructor(
    code: OpdFollowUpErrorCode,
    message?: string,
    details?: Record<string, unknown>,
  ) {
    super(message || OpdFollowUpErrorMessages[code]);
    this.name = "OpdFollowUpError";
    this.code = code;
    this.statusCode = OpdFollowUpError.deriveStatusCode(code);
    this.details = details;
    this.timestamp = new Date();
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Derives HTTP status code from the error code prefix
   *
   * @param code - OPD Follow-Up error code
   * @returns HTTP status code
   */
  private static deriveStatusCode(code: OpdFollowUpErrorCode): number {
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
      code: OpdFollowUpErrorCode;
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
 * @returns OpdFollowUpError with NF_APPOINTMENT_NOT_FOUND code
 *
 * @example
 * ```typescript
 * throw appointmentNotFoundError('apt_123')
 * ```
 */
export function appointmentNotFoundError(
  appointmentId?: string,
): OpdFollowUpError {
  return new OpdFollowUpError(
    OpdFollowUpErrorCodes.NF_APPOINTMENT_NOT_FOUND,
    "Appointment not found",
    appointmentId ? { appointmentId } : undefined,
  );
}

/**
 * Creates a consultation-not-found error
 *
 * @param appointmentId - Appointment ID whose consultation was not found (safe — not PII)
 * @returns OpdFollowUpError with NF_CONSULTATION_NOT_FOUND code
 *
 * @example
 * ```typescript
 * throw consultationNotFoundError('apt_123')
 * ```
 */
export function consultationNotFoundError(
  appointmentId?: string,
): OpdFollowUpError {
  return new OpdFollowUpError(
    OpdFollowUpErrorCodes.NF_CONSULTATION_NOT_FOUND,
    "Consultation not found",
    appointmentId ? { appointmentId } : undefined,
  );
}

/**
 * Creates an invalid follow-up date error
 *
 * @param reason - Reason the date is invalid (no PII)
 * @returns OpdFollowUpError with BIZ_INVALID_FOLLOWUP_DATE code
 *
 * @example
 * ```typescript
 * throw invalidFollowUpDateError('Follow-up date must be in the future')
 * ```
 */
export function invalidFollowUpDateError(reason?: string): OpdFollowUpError {
  return new OpdFollowUpError(
    OpdFollowUpErrorCodes.BIZ_INVALID_FOLLOWUP_DATE,
    "Follow-up date is invalid",
    reason ? { reason } : undefined,
  );
}

/**
 * Creates an already-has-follow-up error
 *
 * @param appointmentId - Appointment ID that already has a follow-up (safe — not PII)
 * @returns OpdFollowUpError with CONF_ALREADY_HAS_FOLLOWUP code
 *
 * @example
 * ```typescript
 * throw alreadyHasFollowUpError('apt_123')
 * ```
 */
export function alreadyHasFollowUpError(
  appointmentId?: string,
): OpdFollowUpError {
  return new OpdFollowUpError(
    OpdFollowUpErrorCodes.CONF_ALREADY_HAS_FOLLOWUP,
    "Appointment already has a scheduled follow-up",
    appointmentId ? { appointmentId } : undefined,
  );
}

/**
 * Creates a database error for the follow-up context
 *
 * @param operation - The database operation that failed
 * @returns OpdFollowUpError with SYS_DATABASE_ERROR code
 *
 * @example
 * ```typescript
 * throw followUpDatabaseError('createFollowUpAppointment')
 * ```
 */
export function followUpDatabaseError(operation?: string): OpdFollowUpError {
  return new OpdFollowUpError(
    OpdFollowUpErrorCodes.SYS_DATABASE_ERROR,
    "Follow-up database operation failed",
    operation ? { operation } : undefined,
  );
}

// =============================================================================
// TYPE GUARD
// =============================================================================

/**
 * Checks if an unknown error is an OpdFollowUpError instance
 *
 * @param error - Unknown error to check
 * @returns True if the error is an OpdFollowUpError
 *
 * @example
 * ```typescript
 * try { ... } catch (err) {
 *   if (isOpdFollowUpError(err)) {
 *     return NextResponse.json(err.toResponse(), { status: err.statusCode })
 *   }
 * }
 * ```
 */
export function isOpdFollowUpError(error: unknown): error is OpdFollowUpError {
  return error instanceof OpdFollowUpError;
}
