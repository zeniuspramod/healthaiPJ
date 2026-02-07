/**
 * Patient Errors
 * Location: apps/hospital/services/patients/patient.errors.ts
 *
 * Standardized error codes, messages, and error class for the Patient domain.
 * Follows DISHA compliance: no PII in error messages.
 *
 * Error Code Pattern: HOSP_PATIENT_{CATEGORY}_{SPECIFIC}
 *
 * Categories:
 * - VAL_ (400): Validation errors
 * - NF_  (404): Not found errors
 * - CONF_(409): Conflict errors
 * - BIZ_ (422): Business rule errors
 * - AUTH_(403): Authorization errors
 * - SEC_ (429): Security/rate-limit errors
 * - SYS_ (500): System errors
 *
 * @module PatientErrors
 */

// =============================================================================
// ERROR CODES
// =============================================================================

export const PatientErrorCodes = {
  // Validation (400)
  VAL_INVALID_INPUT: "HOSP_PATIENT_VAL_INVALID_INPUT",
  VAL_INVALID_PHONE: "HOSP_PATIENT_VAL_INVALID_PHONE",
  VAL_INVALID_AADHAAR: "HOSP_PATIENT_VAL_INVALID_AADHAAR",
  VAL_INVALID_PINCODE: "HOSP_PATIENT_VAL_INVALID_PINCODE",
  VAL_INVALID_FILE_TYPE: "HOSP_PATIENT_VAL_INVALID_FILE_TYPE",
  VAL_FILE_TOO_LARGE: "HOSP_PATIENT_VAL_FILE_TOO_LARGE",
  VAL_MISSING_EMERGENCY_CONTACT: "HOSP_PATIENT_VAL_MISSING_EMERGENCY_CONTACT",

  // Not Found (404)
  NF_NOT_FOUND: "HOSP_PATIENT_NF_NOT_FOUND",
  NF_APPOINTMENT_NOT_FOUND: "HOSP_PATIENT_NF_APPOINTMENT_NOT_FOUND",
  NF_DOCUMENT_NOT_FOUND: "HOSP_PATIENT_NF_DOCUMENT_NOT_FOUND",
  NF_CONTACT_NOT_FOUND: "HOSP_PATIENT_NF_CONTACT_NOT_FOUND",

  // Conflict (409)
  CONF_PHONE_EXISTS: "HOSP_PATIENT_CONF_PHONE_EXISTS",
  CONF_AADHAAR_EXISTS: "HOSP_PATIENT_CONF_AADHAAR_EXISTS",
  CONF_CONCURRENT_EDIT: "HOSP_PATIENT_CONF_CONCURRENT_EDIT",

  // Business (422)
  BIZ_ACTIVE_APPOINTMENTS: "HOSP_PATIENT_BIZ_ACTIVE_APPOINTMENTS",
  BIZ_PENDING_BILLS: "HOSP_PATIENT_BIZ_PENDING_BILLS",
  BIZ_CANNOT_DELETE: "HOSP_PATIENT_BIZ_CANNOT_DELETE",

  // Authorization (403)
  AUTH_PERMISSION_DENIED: "HOSP_PATIENT_AUTH_PERMISSION_DENIED",
  AUTH_SENSITIVE_ACCESS_DENIED: "HOSP_PATIENT_AUTH_SENSITIVE_ACCESS_DENIED",

  // Security (429)
  SEC_RATE_LIMIT_EXCEEDED: "HOSP_PATIENT_SEC_RATE_LIMIT_EXCEEDED",
  SEC_ACCOUNT_LOCKED: "HOSP_PATIENT_SEC_ACCOUNT_LOCKED",

  // System (500)
  SYS_OCR_FAILED: "HOSP_PATIENT_SYS_OCR_FAILED",
  SYS_ENCRYPTION_FAILED: "HOSP_PATIENT_SYS_ENCRYPTION_FAILED",
  SYS_PDF_GENERATION_FAILED: "HOSP_PATIENT_SYS_PDF_GENERATION_FAILED",
  SYS_DATABASE_ERROR: "HOSP_PATIENT_SYS_DATABASE_ERROR",
} as const;

export type PatientErrorCode =
  (typeof PatientErrorCodes)[keyof typeof PatientErrorCodes];

// =============================================================================
// ERROR MESSAGES (NO PII — DISHA Compliance)
// =============================================================================

export const PatientErrorMessages: Record<PatientErrorCode, string> = {
  [PatientErrorCodes.VAL_INVALID_INPUT]: "Invalid input provided",
  [PatientErrorCodes.VAL_INVALID_PHONE]: "Invalid Indian mobile number format",
  [PatientErrorCodes.VAL_INVALID_AADHAAR]: "Invalid Aadhaar number format",
  [PatientErrorCodes.VAL_INVALID_PINCODE]: "Invalid pincode format",
  [PatientErrorCodes.VAL_INVALID_FILE_TYPE]:
    "Invalid file type. Allowed: PDF, JPEG, PNG",
  [PatientErrorCodes.VAL_FILE_TOO_LARGE]:
    "File size exceeds maximum limit of 10MB",
  [PatientErrorCodes.VAL_MISSING_EMERGENCY_CONTACT]:
    "At least one emergency contact with priority 1 is required for IPD admission",
  [PatientErrorCodes.NF_NOT_FOUND]: "Patient not found",
  [PatientErrorCodes.NF_APPOINTMENT_NOT_FOUND]: "Appointment not found",
  [PatientErrorCodes.NF_DOCUMENT_NOT_FOUND]: "Document not found",
  [PatientErrorCodes.NF_CONTACT_NOT_FOUND]: "Emergency contact not found",
  [PatientErrorCodes.CONF_PHONE_EXISTS]:
    "A patient with this phone number already exists",
  [PatientErrorCodes.CONF_AADHAAR_EXISTS]:
    "A patient with this Aadhaar number already exists",
  [PatientErrorCodes.CONF_CONCURRENT_EDIT]:
    "This record is being edited by another user. Please try again",
  [PatientErrorCodes.BIZ_ACTIVE_APPOINTMENTS]:
    "Cannot perform operation: patient has active appointments",
  [PatientErrorCodes.BIZ_PENDING_BILLS]:
    "Cannot perform operation: patient has pending bills",
  [PatientErrorCodes.BIZ_CANNOT_DELETE]:
    "Cannot delete patient record due to existing dependencies",
  [PatientErrorCodes.AUTH_PERMISSION_DENIED]:
    "You do not have permission to perform this action",
  [PatientErrorCodes.AUTH_SENSITIVE_ACCESS_DENIED]:
    "You do not have permission to access sensitive patient data",
  [PatientErrorCodes.SEC_RATE_LIMIT_EXCEEDED]:
    "Too many requests. Please try again later",
  [PatientErrorCodes.SEC_ACCOUNT_LOCKED]:
    "Account temporarily locked due to repeated failures",
  [PatientErrorCodes.SYS_OCR_FAILED]: "Document text extraction failed",
  [PatientErrorCodes.SYS_ENCRYPTION_FAILED]: "Data encryption operation failed",
  [PatientErrorCodes.SYS_PDF_GENERATION_FAILED]: "PDF generation failed",
  [PatientErrorCodes.SYS_DATABASE_ERROR]: "Database operation failed",
};

// =============================================================================
// ERROR CLASS
// =============================================================================

/**
 * Patient-specific error class
 *
 * Provides structured error information with HTTP status code derivation,
 * standard API response formatting, and optional detail metadata.
 *
 * @extends {Error}
 *
 * @example
 * ```typescript
 * throw new PatientError(
 *   PatientErrorCodes.NF_NOT_FOUND,
 *   'Patient not found'
 * )
 * ```
 */
export class PatientError extends Error {
  public readonly code: PatientErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;
  public readonly timestamp: Date;

  /**
   * Creates a new PatientError instance
   *
   * @param code - Structured error code from PatientErrorCodes
   * @param message - Human-readable message (defaults to code's standard message)
   * @param details - Optional metadata for debugging (no PII)
   */
  constructor(
    code: PatientErrorCode,
    message?: string,
    details?: Record<string, unknown>,
  ) {
    super(message || PatientErrorMessages[code]);
    this.name = "PatientError";
    this.code = code;
    this.statusCode = PatientError.deriveStatusCode(code);
    this.details = details;
    this.timestamp = new Date();
    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * Derives HTTP status code from the error code prefix
   *
   * @param code - Patient error code
   * @returns HTTP status code
   */
  private static deriveStatusCode(code: PatientErrorCode): number {
    if (code.includes("_VAL_")) return 400;
    if (code.includes("_AUTH_")) return 403;
    if (code.includes("_NF_")) return 404;
    if (code.includes("_CONF_")) return 409;
    if (code.includes("_BIZ_")) return 422;
    if (code.includes("_SEC_")) return 429;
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
      code: PatientErrorCode;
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
 * @param id - Patient ID that was not found (safe to include — not PII)
 * @returns PatientError with NF_NOT_FOUND code
 */
export function patientNotFoundError(id?: string): PatientError {
  return new PatientError(
    PatientErrorCodes.NF_NOT_FOUND,
    "Patient not found",
    id ? { id } : undefined,
  );
}

/**
 * Creates a phone-already-exists conflict error
 *
 * @returns PatientError with CONF_PHONE_EXISTS code
 */
export function phoneExistsError(): PatientError {
  return new PatientError(PatientErrorCodes.CONF_PHONE_EXISTS);
}

/**
 * Creates an Aadhaar-already-exists conflict error
 *
 * @returns PatientError with CONF_AADHAAR_EXISTS code
 */
export function aadhaarExistsError(): PatientError {
  return new PatientError(PatientErrorCodes.CONF_AADHAAR_EXISTS);
}

/**
 * Creates a concurrent edit conflict error
 *
 * @returns PatientError with CONF_CONCURRENT_EDIT code
 */
export function concurrentEditError(): PatientError {
  return new PatientError(PatientErrorCodes.CONF_CONCURRENT_EDIT);
}

/**
 * Creates a missing emergency contact validation error
 *
 * @returns PatientError with VAL_MISSING_EMERGENCY_CONTACT code
 */
export function missingEmergencyContactError(): PatientError {
  return new PatientError(PatientErrorCodes.VAL_MISSING_EMERGENCY_CONTACT);
}

/**
 * Creates a permission denied authorization error
 *
 * @param action - The action that was denied (e.g., 'patient:update')
 * @returns PatientError with AUTH_PERMISSION_DENIED code
 */
export function permissionDeniedError(action?: string): PatientError {
  return new PatientError(
    PatientErrorCodes.AUTH_PERMISSION_DENIED,
    "You do not have permission to perform this action",
    action ? { action } : undefined,
  );
}

/**
 * Creates a database error
 *
 * @param operation - The database operation that failed (e.g., 'create', 'update')
 * @returns PatientError with SYS_DATABASE_ERROR code
 */
export function databaseError(operation?: string): PatientError {
  return new PatientError(
    PatientErrorCodes.SYS_DATABASE_ERROR,
    "Database operation failed",
    operation ? { operation } : undefined,
  );
}

/**
 * Creates an active-appointments business error (blocks erasure)
 *
 * @param count - Number of active appointments
 * @returns PatientError with BIZ_ACTIVE_APPOINTMENTS code
 */
export function activeAppointmentsError(count: number): PatientError {
  return new PatientError(
    PatientErrorCodes.BIZ_ACTIVE_APPOINTMENTS,
    PatientErrorMessages[PatientErrorCodes.BIZ_ACTIVE_APPOINTMENTS],
    { activeAppointments: count },
  );
}

/**
 * Creates a cannot-delete business error (generic dependency block)
 *
 * @param reason - Human-readable reason for the block
 * @returns PatientError with BIZ_CANNOT_DELETE code
 */
export function cannotDeleteError(reason: string): PatientError {
  return new PatientError(
    PatientErrorCodes.BIZ_CANNOT_DELETE,
    PatientErrorMessages[PatientErrorCodes.BIZ_CANNOT_DELETE],
    { reason },
  );
}

// =============================================================================
// TYPE GUARD
// =============================================================================

/**
 * Checks if an unknown error is a PatientError instance
 *
 * @param error - Unknown error to check
 * @returns True if the error is a PatientError
 *
 * @example
 * ```typescript
 * try { ... } catch (err) {
 *   if (isPatientError(err)) {
 *     return NextResponse.json(err.toResponse(), { status: err.statusCode })
 *   }
 * }
 * ```
 */
export function isPatientError(error: unknown): error is PatientError {
  return error instanceof PatientError;
}
