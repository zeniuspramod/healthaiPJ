/**
 * OPD Consultation Errors
 * Location: apps/hospital/services/opd/consultation/consultation.errors.ts
 *
 * Standardized error codes, messages, and error class for the OPD Consultation domain.
 * Follows DISHA compliance: no PII in error messages.
 *
 * Error Code Pattern: HOSP_OPD_CONSULTATION_{CATEGORY}_{SPECIFIC}
 *
 * Categories:
 * - VAL_  (400): Validation errors
 * - NF_   (404): Not found errors
 * - CONF_ (409): Conflict errors
 * - BIZ_  (422): Business rule violations
 * - AUTH_ (403): Authorization errors
 * - SYS_  (500): System errors
 *
 * @module OpdConsultationErrors
 */

// =============================================================================
// ERROR CODES
// =============================================================================

export const OpdConsultationErrorCodes = {
  // Validation (400)
  VAL_INVALID_INPUT: "HOSP_OPD_CONSULTATION_VAL_INVALID_INPUT",

  // Not Found (404)
  NF_NOT_FOUND: "HOSP_OPD_CONSULTATION_NF_NOT_FOUND",
  NF_APPOINTMENT_NOT_FOUND: "HOSP_OPD_CONSULTATION_NF_APPOINTMENT_NOT_FOUND",
  NF_DIAGNOSIS_NOT_FOUND: "HOSP_OPD_CONSULTATION_NF_DIAGNOSIS_NOT_FOUND",

  // Conflict (409)
  CONF_ALREADY_FINALIZED: "HOSP_OPD_CONSULTATION_CONF_ALREADY_FINALIZED",

  // Business (422)
  BIZ_MISSING_CHIEF_COMPLAINT:
    "HOSP_OPD_CONSULTATION_BIZ_MISSING_CHIEF_COMPLAINT",
  BIZ_MISSING_DIAGNOSIS: "HOSP_OPD_CONSULTATION_BIZ_MISSING_DIAGNOSIS",
  BIZ_INVALID_APPOINTMENT_STATUS:
    "HOSP_OPD_CONSULTATION_BIZ_INVALID_APPOINTMENT_STATUS",

  // Authorization (403)
  AUTH_PERMISSION_DENIED: "HOSP_OPD_CONSULTATION_AUTH_PERMISSION_DENIED",

  // System (500)
  SYS_DATABASE_ERROR: "HOSP_OPD_CONSULTATION_SYS_DATABASE_ERROR",
} as const;

export type OpdConsultationErrorCode =
  (typeof OpdConsultationErrorCodes)[keyof typeof OpdConsultationErrorCodes];

// =============================================================================
// ERROR MESSAGES (NO PII — DISHA Compliance)
// =============================================================================

export const OpdConsultationErrorMessages: Record<
  OpdConsultationErrorCode,
  string
> = {
  [OpdConsultationErrorCodes.VAL_INVALID_INPUT]:
    "Invalid consultation input provided",
  [OpdConsultationErrorCodes.NF_NOT_FOUND]: "Consultation not found",
  [OpdConsultationErrorCodes.NF_APPOINTMENT_NOT_FOUND]: "Appointment not found",
  [OpdConsultationErrorCodes.NF_DIAGNOSIS_NOT_FOUND]: "Diagnosis not found",
  [OpdConsultationErrorCodes.CONF_ALREADY_FINALIZED]:
    "Consultation has already been finalized",
  [OpdConsultationErrorCodes.BIZ_MISSING_CHIEF_COMPLAINT]:
    "Cannot finalize consultation without a chief complaint",
  [OpdConsultationErrorCodes.BIZ_MISSING_DIAGNOSIS]:
    "Cannot finalize consultation without at least one diagnosis",
  [OpdConsultationErrorCodes.BIZ_INVALID_APPOINTMENT_STATUS]:
    "Appointment is not in a valid status for consultation",
  [OpdConsultationErrorCodes.AUTH_PERMISSION_DENIED]:
    "Permission denied for consultation operation",
  [OpdConsultationErrorCodes.SYS_DATABASE_ERROR]:
    "Consultation database operation failed",
};

// =============================================================================
// ERROR CLASS
// =============================================================================

/**
 * OPD Consultation domain error class
 *
 * Provides structured error information with HTTP status code derivation,
 * standard API response formatting, and optional detail metadata.
 *
 * @extends {Error}
 *
 * @example
 * ```typescript
 * throw new OpdConsultationError(
 *   OpdConsultationErrorCodes.NF_NOT_FOUND,
 *   'Consultation not found'
 * )
 * ```
 */
export class OpdConsultationError extends Error {
  public readonly code: OpdConsultationErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;
  public readonly timestamp: Date;

  /**
   * Creates a new OpdConsultationError instance
   *
   * @param code - Structured error code from OpdConsultationErrorCodes
   * @param message - Human-readable message (defaults to code's standard message)
   * @param details - Optional metadata for debugging (no PII)
   */
  constructor(
    code: OpdConsultationErrorCode,
    message?: string,
    details?: Record<string, unknown>,
  ) {
    super(message || OpdConsultationErrorMessages[code]);
    this.name = "OpdConsultationError";
    this.code = code;
    this.statusCode = OpdConsultationError.deriveStatusCode(code);
    this.details = details;
    this.timestamp = new Date();
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Derives HTTP status code from the error code prefix
   *
   * @param code - OPD Consultation error code
   * @returns HTTP status code
   */
  private static deriveStatusCode(code: OpdConsultationErrorCode): number {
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
      code: OpdConsultationErrorCode;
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
 * @param appointmentId - Appointment ID for the consultation (safe — not PII)
 * @returns OpdConsultationError with NF_NOT_FOUND code
 */
export function consultationNotFoundError(
  appointmentId?: string,
): OpdConsultationError {
  return new OpdConsultationError(
    OpdConsultationErrorCodes.NF_NOT_FOUND,
    "Consultation not found",
    appointmentId ? { appointmentId } : undefined,
  );
}

/**
 * Creates an already-finalized error
 *
 * @param appointmentId - Appointment ID for the finalized consultation (safe — not PII)
 * @returns OpdConsultationError with CONF_ALREADY_FINALIZED code
 */
export function alreadyFinalizedError(
  appointmentId?: string,
): OpdConsultationError {
  return new OpdConsultationError(
    OpdConsultationErrorCodes.CONF_ALREADY_FINALIZED,
    "Consultation has already been finalized",
    appointmentId ? { appointmentId } : undefined,
  );
}

/**
 * Creates a missing-chief-complaint error for finalization validation
 *
 * @returns OpdConsultationError with BIZ_MISSING_CHIEF_COMPLAINT code
 */
export function missingChiefComplaintError(): OpdConsultationError {
  return new OpdConsultationError(
    OpdConsultationErrorCodes.BIZ_MISSING_CHIEF_COMPLAINT,
    "Cannot finalize consultation without a chief complaint",
    { missingFields: ["chiefComplaint"] },
  );
}

/**
 * Creates a missing-diagnosis error for finalization validation
 *
 * @returns OpdConsultationError with BIZ_MISSING_DIAGNOSIS code
 */
export function missingDiagnosisError(): OpdConsultationError {
  return new OpdConsultationError(
    OpdConsultationErrorCodes.BIZ_MISSING_DIAGNOSIS,
    "Cannot finalize consultation without at least one diagnosis",
    { missingFields: ["diagnosis"] },
  );
}

/**
 * Creates an appointment-not-found error
 *
 * @param appointmentId - Appointment ID that was not found (safe — not PII)
 * @returns OpdConsultationError with NF_APPOINTMENT_NOT_FOUND code
 */
export function appointmentNotFoundError(
  appointmentId?: string,
): OpdConsultationError {
  return new OpdConsultationError(
    OpdConsultationErrorCodes.NF_APPOINTMENT_NOT_FOUND,
    "Appointment not found",
    appointmentId ? { appointmentId } : undefined,
  );
}

/**
 * Creates a diagnosis-not-found error
 *
 * @param diagnosisId - Diagnosis ID that was not found (safe — not PII)
 * @returns OpdConsultationError with NF_DIAGNOSIS_NOT_FOUND code
 */
export function diagnosisNotFoundError(
  diagnosisId?: string,
): OpdConsultationError {
  return new OpdConsultationError(
    OpdConsultationErrorCodes.NF_DIAGNOSIS_NOT_FOUND,
    "Diagnosis not found",
    diagnosisId ? { diagnosisId } : undefined,
  );
}

/**
 * Creates an invalid-appointment-status error
 *
 * @param currentStatus - The current appointment status (safe — not PII)
 * @returns OpdConsultationError with BIZ_INVALID_APPOINTMENT_STATUS code
 */
export function invalidAppointmentStatusError(
  currentStatus?: string,
): OpdConsultationError {
  return new OpdConsultationError(
    OpdConsultationErrorCodes.BIZ_INVALID_APPOINTMENT_STATUS,
    "Appointment is not in a valid status for consultation",
    currentStatus ? { currentStatus } : undefined,
  );
}

/**
 * Creates a database error for the consultation context
 *
 * @param operation - The database operation that failed
 * @returns OpdConsultationError with SYS_DATABASE_ERROR code
 */
export function consultationDatabaseError(
  operation?: string,
): OpdConsultationError {
  return new OpdConsultationError(
    OpdConsultationErrorCodes.SYS_DATABASE_ERROR,
    "Consultation database operation failed",
    operation ? { operation } : undefined,
  );
}

// =============================================================================
// TYPE GUARD
// =============================================================================

/**
 * Checks if an unknown error is an OpdConsultationError instance
 *
 * @param error - Unknown error to check
 * @returns True if the error is an OpdConsultationError
 *
 * @example
 * ```typescript
 * try { ... } catch (err) {
 *   if (isOpdConsultationError(err)) {
 *     return NextResponse.json(err.toResponse(), { status: err.statusCode })
 *   }
 * }
 * ```
 */
export function isOpdConsultationError(
  error: unknown,
): error is OpdConsultationError {
  return error instanceof OpdConsultationError;
}
