/**
 * Emergency Contact Errors
 * Location: apps/hospital/services/emergency-contacts/emergency-contact.errors.ts
 *
 * Standardized error codes, messages, and error class for the Emergency Contact domain.
 * Follows DISHA compliance: no PII in error messages.
 *
 * Error Code Pattern: HOSP_EMCONTACT_{CATEGORY}_{SPECIFIC}
 *
 * Categories:
 * - VAL_ (400): Validation errors
 * - NF_  (404): Not found errors
 * - CONF_(409): Conflict errors
 * - BIZ_ (422): Business rule errors
 * - SYS_ (500): System errors
 *
 * @module EmergencyContactErrors
 */

// =============================================================================
// ERROR CODES
// =============================================================================

export const EmergencyContactErrorCodes = {
  // Validation (400)
  VAL_INVALID_INPUT: "HOSP_EMCONTACT_VAL_INVALID_INPUT",

  // Not Found (404)
  NF_NOT_FOUND: "HOSP_EMCONTACT_NF_NOT_FOUND",
  NF_PATIENT_NOT_FOUND: "HOSP_EMCONTACT_NF_PATIENT_NOT_FOUND",

  // Conflict (409)
  CONF_PRIORITY_CONFLICT: "HOSP_EMCONTACT_CONF_PRIORITY_CONFLICT",

  // Business (422)
  BIZ_MAX_CONTACTS_EXCEEDED: "HOSP_EMCONTACT_BIZ_MAX_CONTACTS_EXCEEDED",
  BIZ_PRIORITY_ONE_REQUIRED: "HOSP_EMCONTACT_BIZ_PRIORITY_ONE_REQUIRED",

  // System (500)
  SYS_DATABASE_ERROR: "HOSP_EMCONTACT_SYS_DATABASE_ERROR",
} as const;

export type EmergencyContactErrorCode =
  (typeof EmergencyContactErrorCodes)[keyof typeof EmergencyContactErrorCodes];

// =============================================================================
// ERROR MESSAGES (NO PII — DISHA Compliance)
// =============================================================================

export const EmergencyContactErrorMessages: Record<
  EmergencyContactErrorCode,
  string
> = {
  [EmergencyContactErrorCodes.VAL_INVALID_INPUT]: "Invalid input provided",
  [EmergencyContactErrorCodes.NF_NOT_FOUND]: "Emergency contact not found",
  [EmergencyContactErrorCodes.NF_PATIENT_NOT_FOUND]: "Patient not found",
  [EmergencyContactErrorCodes.CONF_PRIORITY_CONFLICT]:
    "Another emergency contact already has this priority level",
  [EmergencyContactErrorCodes.BIZ_MAX_CONTACTS_EXCEEDED]:
    "Maximum number of emergency contacts reached",
  [EmergencyContactErrorCodes.BIZ_PRIORITY_ONE_REQUIRED]:
    "At least one emergency contact with priority 1 is required for IPD workflow",
  [EmergencyContactErrorCodes.SYS_DATABASE_ERROR]: "Database operation failed",
};

// =============================================================================
// ERROR CLASS
// =============================================================================

/**
 * Emergency contact domain error class
 *
 * Provides structured error information with HTTP status code derivation,
 * standard API response formatting, and optional detail metadata.
 *
 * @extends {Error}
 *
 * @example
 * ```typescript
 * throw new EmergencyContactError(
 *   EmergencyContactErrorCodes.NF_NOT_FOUND,
 *   'Emergency contact not found'
 * )
 * ```
 */
export class EmergencyContactError extends Error {
  public readonly code: EmergencyContactErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;
  public readonly timestamp: Date;

  /**
   * Creates a new EmergencyContactError instance
   *
   * @param code - Structured error code from EmergencyContactErrorCodes
   * @param message - Human-readable message (defaults to code's standard message)
   * @param details - Optional metadata for debugging (no PII)
   */
  constructor(
    code: EmergencyContactErrorCode,
    message?: string,
    details?: Record<string, unknown>,
  ) {
    super(message || EmergencyContactErrorMessages[code]);
    this.name = "EmergencyContactError";
    this.code = code;
    this.statusCode = EmergencyContactError.deriveStatusCode(code);
    this.details = details;
    this.timestamp = new Date();
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Derives HTTP status code from the error code prefix
   *
   * @param code - Emergency contact error code
   * @returns HTTP status code
   */
  private static deriveStatusCode(code: EmergencyContactErrorCode): number {
    if (code.includes("_VAL_")) return 400;
    if (code.includes("_NF_")) return 404;
    if (code.includes("_CONF_")) return 409;
    if (code.includes("_BIZ_")) return 422;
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
      code: EmergencyContactErrorCode;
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
 * Creates an emergency-contact-not-found error
 *
 * @param id - Contact ID that was not found (safe to include — not PII)
 * @returns EmergencyContactError with NF_NOT_FOUND code
 */
export function contactNotFoundError(id?: string): EmergencyContactError {
  return new EmergencyContactError(
    EmergencyContactErrorCodes.NF_NOT_FOUND,
    "Emergency contact not found",
    id ? { id } : undefined,
  );
}

/**
 * Creates a patient-not-found error for the emergency contact context
 *
 * @param patientId - Patient ID that was not found (safe — not PII)
 * @returns EmergencyContactError with NF_PATIENT_NOT_FOUND code
 */
export function patientNotFoundError(
  patientId?: string,
): EmergencyContactError {
  return new EmergencyContactError(
    EmergencyContactErrorCodes.NF_PATIENT_NOT_FOUND,
    "Patient not found",
    patientId ? { patientId } : undefined,
  );
}

/**
 * Creates a priority-one-required business rule error
 *
 * @returns EmergencyContactError with BIZ_PRIORITY_ONE_REQUIRED code
 */
export function priorityOneRequiredError(): EmergencyContactError {
  return new EmergencyContactError(
    EmergencyContactErrorCodes.BIZ_PRIORITY_ONE_REQUIRED,
  );
}

/**
 * Creates a max-contacts-exceeded business rule error
 *
 * @param max - Maximum allowed contacts
 * @returns EmergencyContactError with BIZ_MAX_CONTACTS_EXCEEDED code
 */
export function maxContactsExceededError(max: number): EmergencyContactError {
  return new EmergencyContactError(
    EmergencyContactErrorCodes.BIZ_MAX_CONTACTS_EXCEEDED,
    "Maximum number of emergency contacts reached",
    { maxAllowed: max },
  );
}

/**
 * Creates a database error
 *
 * @param operation - The database operation that failed
 * @returns EmergencyContactError with SYS_DATABASE_ERROR code
 */
export function databaseError(operation?: string): EmergencyContactError {
  return new EmergencyContactError(
    EmergencyContactErrorCodes.SYS_DATABASE_ERROR,
    "Database operation failed",
    operation ? { operation } : undefined,
  );
}

// =============================================================================
// TYPE GUARD
// =============================================================================

/**
 * Checks if an unknown error is an EmergencyContactError instance
 *
 * @param error - Unknown error to check
 * @returns True if the error is an EmergencyContactError
 *
 * @example
 * ```typescript
 * try { ... } catch (err) {
 *   if (isEmergencyContactError(err)) {
 *     return NextResponse.json(err.toResponse(), { status: err.statusCode })
 *   }
 * }
 * ```
 */
export function isEmergencyContactError(
  error: unknown,
): error is EmergencyContactError {
  return error instanceof EmergencyContactError;
}
