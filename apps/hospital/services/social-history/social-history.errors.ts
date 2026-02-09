/**
 * Social History Errors
 * Location: apps/hospital/services/social-history/social-history.errors.ts
 *
 * Standardized error codes, messages, and error class for the Social History domain.
 * Follows DISHA compliance: no PII in error messages.
 *
 * Error Code Pattern: HOSP_SOCIAL_HISTORY_{CATEGORY}_{SPECIFIC}
 *
 * Categories:
 * - VAL_ (400): Validation errors
 * - NF_  (404): Not found errors
 * - SYS_ (500): System errors
 *
 * @module SocialHistoryErrors
 */

// =============================================================================
// ERROR CODES
// =============================================================================

export const SocialHistoryErrorCodes = {
  // Validation (400)
  VAL_INVALID_INPUT: "HOSP_SOCIAL_HISTORY_VAL_INVALID_INPUT",

  // Not Found (404)
  NF_NOT_FOUND: "HOSP_SOCIAL_HISTORY_NF_NOT_FOUND",
  NF_PATIENT_NOT_FOUND: "HOSP_SOCIAL_HISTORY_NF_PATIENT_NOT_FOUND",

  // System (500)
  SYS_DATABASE_ERROR: "HOSP_SOCIAL_HISTORY_SYS_DATABASE_ERROR",
} as const;

export type SocialHistoryErrorCode =
  (typeof SocialHistoryErrorCodes)[keyof typeof SocialHistoryErrorCodes];

// =============================================================================
// ERROR MESSAGES (NO PII — DISHA Compliance)
// =============================================================================

export const SocialHistoryErrorMessages: Record<
  SocialHistoryErrorCode,
  string
> = {
  [SocialHistoryErrorCodes.VAL_INVALID_INPUT]: "Invalid input provided",
  [SocialHistoryErrorCodes.NF_NOT_FOUND]: "Social history not found",
  [SocialHistoryErrorCodes.NF_PATIENT_NOT_FOUND]: "Patient not found",
  [SocialHistoryErrorCodes.SYS_DATABASE_ERROR]: "Database operation failed",
};

// =============================================================================
// ERROR CLASS
// =============================================================================

/**
 * Social history domain error class
 *
 * Provides structured error information with HTTP status code derivation,
 * standard API response formatting, and optional detail metadata.
 *
 * @extends {Error}
 *
 * @example
 * ```typescript
 * throw new SocialHistoryError(
 *   SocialHistoryErrorCodes.NF_NOT_FOUND,
 *   'Social history not found'
 * )
 * ```
 */
export class SocialHistoryError extends Error {
  public readonly code: SocialHistoryErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;
  public readonly timestamp: Date;

  /**
   * Creates a new SocialHistoryError instance
   *
   * @param code - Structured error code from SocialHistoryErrorCodes
   * @param message - Human-readable message (defaults to code's standard message)
   * @param details - Optional metadata for debugging (no PII)
   */
  constructor(
    code: SocialHistoryErrorCode,
    message?: string,
    details?: Record<string, unknown>,
  ) {
    super(message || SocialHistoryErrorMessages[code]);
    this.name = "SocialHistoryError";
    this.code = code;
    this.statusCode = SocialHistoryError.deriveStatusCode(code);
    this.details = details;
    this.timestamp = new Date();
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Derives HTTP status code from the error code prefix
   *
   * @param code - Social history error code
   * @returns HTTP status code
   */
  private static deriveStatusCode(code: SocialHistoryErrorCode): number {
    if (code.includes("_VAL_")) return 400;
    if (code.includes("_NF_")) return 404;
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
      code: SocialHistoryErrorCode;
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
 * Creates a social-history-not-found error
 *
 * @param patientId - Patient ID whose social history was not found (safe — not PII)
 * @returns SocialHistoryError with NF_NOT_FOUND code
 */
export function socialHistoryNotFoundError(
  patientId?: string,
): SocialHistoryError {
  return new SocialHistoryError(
    SocialHistoryErrorCodes.NF_NOT_FOUND,
    "Social history not found",
    patientId ? { patientId } : undefined,
  );
}

/**
 * Creates a patient-not-found error for the social history context
 *
 * @param patientId - Patient ID that was not found (safe — not PII)
 * @returns SocialHistoryError with NF_PATIENT_NOT_FOUND code
 */
export function patientNotFoundError(patientId?: string): SocialHistoryError {
  return new SocialHistoryError(
    SocialHistoryErrorCodes.NF_PATIENT_NOT_FOUND,
    "Patient not found",
    patientId ? { patientId } : undefined,
  );
}

/**
 * Creates a database error
 *
 * @param operation - The database operation that failed
 * @returns SocialHistoryError with SYS_DATABASE_ERROR code
 */
export function databaseError(operation?: string): SocialHistoryError {
  return new SocialHistoryError(
    SocialHistoryErrorCodes.SYS_DATABASE_ERROR,
    "Database operation failed",
    operation ? { operation } : undefined,
  );
}

// =============================================================================
// TYPE GUARD
// =============================================================================

/**
 * Checks if an unknown error is a SocialHistoryError instance
 *
 * @param error - Unknown error to check
 * @returns True if the error is a SocialHistoryError
 *
 * @example
 * ```typescript
 * try { ... } catch (err) {
 *   if (isSocialHistoryError(err)) {
 *     return NextResponse.json(err.toResponse(), { status: err.statusCode })
 *   }
 * }
 * ```
 */
export function isSocialHistoryError(
  error: unknown,
): error is SocialHistoryError {
  return error instanceof SocialHistoryError;
}
