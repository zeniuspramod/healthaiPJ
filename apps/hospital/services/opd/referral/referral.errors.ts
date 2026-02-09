/**
 * OPD Referral Errors
 * Location: apps/hospital/services/opd/referral/referral.errors.ts
 *
 * Standardized error codes, messages, and error class for the OPD Referral domain.
 * Follows DISHA compliance: no PII in error messages.
 *
 * Error Code Pattern: HOSP_OPD_REFERRAL_{CATEGORY}_{SPECIFIC}
 *
 * Categories:
 * - VAL_  (400): Validation errors
 * - NF_   (404): Not found errors
 * - AUTH_ (403): Authorization errors
 * - SYS_  (500): System errors
 *
 * @module OpdReferralErrors
 */

// =============================================================================
// ERROR CODES
// =============================================================================

export const OpdReferralErrorCodes = {
  // Validation (400)
  VAL_INVALID_INPUT: "HOSP_OPD_REFERRAL_VAL_INVALID_INPUT",
  VAL_MISSING_TARGET: "HOSP_OPD_REFERRAL_VAL_MISSING_TARGET",

  // Not Found (404)
  NF_CONSULTATION_NOT_FOUND: "HOSP_OPD_REFERRAL_NF_CONSULTATION_NOT_FOUND",
  NF_APPOINTMENT_NOT_FOUND: "HOSP_OPD_REFERRAL_NF_APPOINTMENT_NOT_FOUND",

  // Authorization (403)
  AUTH_PERMISSION_DENIED: "HOSP_OPD_REFERRAL_AUTH_PERMISSION_DENIED",

  // System (500)
  SYS_DATABASE_ERROR: "HOSP_OPD_REFERRAL_SYS_DATABASE_ERROR",
} as const;

export type OpdReferralErrorCode =
  (typeof OpdReferralErrorCodes)[keyof typeof OpdReferralErrorCodes];

// =============================================================================
// ERROR MESSAGES (NO PII — DISHA Compliance)
// =============================================================================

export const OpdReferralErrorMessages: Record<OpdReferralErrorCode, string> = {
  [OpdReferralErrorCodes.VAL_INVALID_INPUT]: "Invalid referral input provided",
  [OpdReferralErrorCodes.VAL_MISSING_TARGET]:
    "Missing referral target — department or facility is required",
  [OpdReferralErrorCodes.NF_CONSULTATION_NOT_FOUND]: "Consultation not found",
  [OpdReferralErrorCodes.NF_APPOINTMENT_NOT_FOUND]: "Appointment not found",
  [OpdReferralErrorCodes.AUTH_PERMISSION_DENIED]:
    "Permission denied for referral operation",
  [OpdReferralErrorCodes.SYS_DATABASE_ERROR]:
    "Referral database operation failed",
};

// =============================================================================
// ERROR CLASS
// =============================================================================

/**
 * OPD Referral domain error class
 *
 * Provides structured error information with HTTP status code derivation,
 * standard API response formatting, and optional detail metadata.
 *
 * @extends {Error}
 *
 * @example
 * ```typescript
 * throw new OpdReferralError(
 *   OpdReferralErrorCodes.NF_CONSULTATION_NOT_FOUND,
 *   'Consultation not found'
 * )
 * ```
 */
export class OpdReferralError extends Error {
  public readonly code: OpdReferralErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;
  public readonly timestamp: Date;

  /**
   * Creates a new OpdReferralError instance
   *
   * @param code - Structured error code from OpdReferralErrorCodes
   * @param message - Human-readable message (defaults to code's standard message)
   * @param details - Optional metadata for debugging (no PII)
   */
  constructor(
    code: OpdReferralErrorCode,
    message?: string,
    details?: Record<string, unknown>,
  ) {
    super(message || OpdReferralErrorMessages[code]);
    this.name = "OpdReferralError";
    this.code = code;
    this.statusCode = OpdReferralError.deriveStatusCode(code);
    this.details = details;
    this.timestamp = new Date();
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Derives HTTP status code from the error code prefix
   *
   * @param code - OPD Referral error code
   * @returns HTTP status code
   */
  private static deriveStatusCode(code: OpdReferralErrorCode): number {
    if (code.includes("_VAL_")) return 400;
    if (code.includes("_NF_")) return 404;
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
      code: OpdReferralErrorCode;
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
 * Creates a consultation-not-found error
 *
 * @param appointmentId - Appointment ID whose consultation was not found (safe — not PII)
 * @returns OpdReferralError with NF_CONSULTATION_NOT_FOUND code
 *
 * @example
 * ```typescript
 * throw consultationNotFoundError('apt_123')
 * ```
 */
export function consultationNotFoundError(
  appointmentId?: string,
): OpdReferralError {
  return new OpdReferralError(
    OpdReferralErrorCodes.NF_CONSULTATION_NOT_FOUND,
    "Consultation not found",
    appointmentId ? { appointmentId } : undefined,
  );
}

/**
 * Creates an appointment-not-found error
 *
 * @param appointmentId - Appointment ID that was not found (safe — not PII)
 * @returns OpdReferralError with NF_APPOINTMENT_NOT_FOUND code
 *
 * @example
 * ```typescript
 * throw appointmentNotFoundError('apt_123')
 * ```
 */
export function appointmentNotFoundError(
  appointmentId?: string,
): OpdReferralError {
  return new OpdReferralError(
    OpdReferralErrorCodes.NF_APPOINTMENT_NOT_FOUND,
    "Appointment not found",
    appointmentId ? { appointmentId } : undefined,
  );
}

/**
 * Creates a missing-referral-target error
 *
 * @param referralType - The referral type missing a target (e.g., "internal", "external")
 * @returns OpdReferralError with VAL_MISSING_TARGET code
 *
 * @example
 * ```typescript
 * throw missingTargetError('internal')
 * ```
 */
export function missingTargetError(referralType?: string): OpdReferralError {
  return new OpdReferralError(
    OpdReferralErrorCodes.VAL_MISSING_TARGET,
    "Missing referral target — department or facility is required",
    referralType ? { referralType } : undefined,
  );
}

/**
 * Creates a database error for the referral context
 *
 * @param operation - The database operation that failed
 * @returns OpdReferralError with SYS_DATABASE_ERROR code
 *
 * @example
 * ```typescript
 * throw referralDatabaseError('createReferral')
 * ```
 */
export function referralDatabaseError(operation?: string): OpdReferralError {
  return new OpdReferralError(
    OpdReferralErrorCodes.SYS_DATABASE_ERROR,
    "Referral database operation failed",
    operation ? { operation } : undefined,
  );
}

// =============================================================================
// TYPE GUARD
// =============================================================================

/**
 * Checks if an unknown error is an OpdReferralError instance
 *
 * @param error - Unknown error to check
 * @returns True if the error is an OpdReferralError
 *
 * @example
 * ```typescript
 * try { ... } catch (err) {
 *   if (isOpdReferralError(err)) {
 *     return NextResponse.json(err.toResponse(), { status: err.statusCode })
 *   }
 * }
 * ```
 */
export function isOpdReferralError(error: unknown): error is OpdReferralError {
  return error instanceof OpdReferralError;
}
