/**
 * Consent Template Errors
 * Location: apps/hospital/services/consent-template/consent-template.errors.ts
 * Requirements: 10.1-10.11
 *
 * Domain-specific error codes and error class for Consent Template.
 */

// =============================================================================
// ERROR CODES
// =============================================================================

export const ConsentTemplateErrorCodes = {
  // Not Found Errors
  NF_NOT_FOUND: "HOSP_CONSENT_TPL_NF_NOT_FOUND",

  // Validation Errors
  VAL_INVALID_CODE: "HOSP_CONSENT_TPL_VAL_INVALID_CODE",
  VAL_INVALID_CONTENT: "HOSP_CONSENT_TPL_VAL_INVALID_CONTENT",
  VAL_MISSING_ENGLISH: "HOSP_CONSENT_TPL_VAL_MISSING_ENGLISH",
  VAL_INVALID_DATE_RANGE: "HOSP_CONSENT_TPL_VAL_INVALID_DATE_RANGE",

  // Conflict Errors
  CONFLICT_CODE_VERSION_EXISTS: "HOSP_CONSENT_TPL_CONFLICT_CODE_VERSION_EXISTS",

  // Business Logic Errors
  BL_HAS_CONSENTS: "HOSP_CONSENT_TPL_BL_HAS_CONSENTS",
  BL_CANNOT_DEACTIVATE_REQUIRED:
    "HOSP_CONSENT_TPL_BL_CANNOT_DEACTIVATE_REQUIRED",
  BL_VERSION_EXISTS: "HOSP_CONSENT_TPL_BL_VERSION_EXISTS",

  // Authorization Errors
  AUTH_UNAUTHORIZED: "HOSP_CONSENT_TPL_AUTH_UNAUTHORIZED",

  // System Errors
  SYS_DATABASE_ERROR: "HOSP_CONSENT_TPL_SYS_DATABASE_ERROR",
} as const;

export type ConsentTemplateErrorCode =
  (typeof ConsentTemplateErrorCodes)[keyof typeof ConsentTemplateErrorCodes];

// =============================================================================
// ERROR CLASS
// =============================================================================

export class ConsentTemplateError extends Error {
  public readonly code: ConsentTemplateErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;

  constructor(
    code: ConsentTemplateErrorCode,
    message: string,
    statusCode: number = 400,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "ConsentTemplateError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, ConsentTemplateError.prototype);
  }

  toResponse() {
    return {
      success: false,
      error: {
        code: this.code,
        message: this.message,
        details: this.details,
        timestamp: new Date().toISOString(),
      },
    };
  }
}

// =============================================================================
// TYPE GUARD
// =============================================================================

export function isConsentTemplateError(
  error: unknown,
): error is ConsentTemplateError {
  return error instanceof ConsentTemplateError;
}

// =============================================================================
// ERROR FACTORY FUNCTIONS
// =============================================================================

export function templateNotFoundError(id: string): ConsentTemplateError {
  return new ConsentTemplateError(
    ConsentTemplateErrorCodes.NF_NOT_FOUND,
    "Consent template not found",
    404,
    { templateId: id },
  );
}

export function codeVersionExistsError(
  code: string,
  version: string,
): ConsentTemplateError {
  return new ConsentTemplateError(
    ConsentTemplateErrorCodes.CONFLICT_CODE_VERSION_EXISTS,
    `Consent template with code "${code}" and version "${version}" already exists`,
    409,
    { code, version },
  );
}

export function hasConsentsError(
  id: string,
  consentCount: number,
): ConsentTemplateError {
  return new ConsentTemplateError(
    ConsentTemplateErrorCodes.BL_HAS_CONSENTS,
    `Cannot delete template with ${consentCount} patient consents. Deactivate instead.`,
    400,
    { templateId: id, consentCount },
  );
}

export function cannotDeactivateRequiredError(
  code: string,
): ConsentTemplateError {
  return new ConsentTemplateError(
    ConsentTemplateErrorCodes.BL_CANNOT_DEACTIVATE_REQUIRED,
    `Cannot deactivate required consent template "${code}". Create a new version instead.`,
    400,
    { code },
  );
}

export function invalidDateRangeError(): ConsentTemplateError {
  return new ConsentTemplateError(
    ConsentTemplateErrorCodes.VAL_INVALID_DATE_RANGE,
    "Effective end date must be after effective start date",
    400,
  );
}

export function missingEnglishContentError(): ConsentTemplateError {
  return new ConsentTemplateError(
    ConsentTemplateErrorCodes.VAL_MISSING_ENGLISH,
    "English (en) content is required for all consent templates",
    400,
  );
}

export function versionExistsError(
  code: string,
  version: string,
): ConsentTemplateError {
  return new ConsentTemplateError(
    ConsentTemplateErrorCodes.BL_VERSION_EXISTS,
    `Version "${version}" already exists for template "${code}"`,
    409,
    { code, version },
  );
}
