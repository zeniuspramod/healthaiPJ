/**
 * Survey Template Errors
 * Location: apps/hospital/services/survey-template/survey-template.errors.ts
 * Requirements: 1.6, 1.7, 3.6, 4.5, 4.6, 4.7, 5.1, 5.2, 5.3, 6.4, 6.5, 6.6, 6.7, 6.8
 * COMPLIANCE: DISHA — No PII in error messages
 *
 * Domain-specific error codes, error class, type guard, and factory functions
 * for Survey Template and Survey Question operations.
 */

// =============================================================================
// ERROR CODES
// =============================================================================

export const SurveyTemplateErrorCodes = {
  // Not Found (404)
  NF_NOT_FOUND: "HOSP_SURVEY_TPL_NF_NOT_FOUND",
  NF_QUESTION_NOT_FOUND: "HOSP_SURVEY_TPL_NF_QUESTION_NOT_FOUND",

  // Validation (400)
  VAL_INVALID_CODE: "HOSP_SURVEY_TPL_VAL_INVALID_CODE",
  VAL_INVALID_DATE_RANGE: "HOSP_SURVEY_TPL_VAL_INVALID_DATE_RANGE",
  VAL_INVALID_TARGET: "HOSP_SURVEY_TPL_VAL_INVALID_TARGET",
  VAL_INVALID_TRIGGER: "HOSP_SURVEY_TPL_VAL_INVALID_TRIGGER",
  VAL_INVALID_INCENTIVE: "HOSP_SURVEY_TPL_VAL_INVALID_INCENTIVE",
  VAL_INVALID_OPTIONS: "HOSP_SURVEY_TPL_VAL_INVALID_OPTIONS",
  VAL_INVALID_RATING_RANGE: "HOSP_SURVEY_TPL_VAL_INVALID_RATING_RANGE",
  VAL_INVALID_SCALE_RANGE: "HOSP_SURVEY_TPL_VAL_INVALID_SCALE_RANGE",
  VAL_INVALID_CONDITION: "HOSP_SURVEY_TPL_VAL_INVALID_CONDITION",
  VAL_INVALID_DEPENDENCY: "HOSP_SURVEY_TPL_VAL_INVALID_DEPENDENCY",

  // Conflict (409)
  CONFLICT_CODE_EXISTS: "HOSP_SURVEY_TPL_CONFLICT_CODE_EXISTS",

  // Business Logic (400)
  BL_HAS_RESPONSES: "HOSP_SURVEY_TPL_BL_HAS_RESPONSES",
  BL_INVALID_STATUS_TRANSITION: "HOSP_SURVEY_TPL_BL_INVALID_STATUS_TRANSITION",
  BL_NO_QUESTIONS: "HOSP_SURVEY_TPL_BL_NO_QUESTIONS",
  BL_HAS_DEPENDENTS: "HOSP_SURVEY_TPL_BL_HAS_DEPENDENTS",

  // Authorization (401)
  AUTH_UNAUTHORIZED: "HOSP_SURVEY_TPL_AUTH_UNAUTHORIZED",

  // System (500)
  SYS_DATABASE_ERROR: "HOSP_SURVEY_TPL_SYS_DATABASE_ERROR",
} as const;

export type SurveyTemplateErrorCode =
  (typeof SurveyTemplateErrorCodes)[keyof typeof SurveyTemplateErrorCodes];

// =============================================================================
// ERROR CLASS
// =============================================================================

export class SurveyTemplateError extends Error {
  public readonly code: SurveyTemplateErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;

  constructor(
    code: SurveyTemplateErrorCode,
    message: string,
    statusCode?: number,
    details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = "SurveyTemplateError";
    this.code = code;
    this.statusCode = statusCode ?? SurveyTemplateError.deriveStatusCode(code);
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }

  private static deriveStatusCode(code: SurveyTemplateErrorCode): number {
    if (code.includes("_NF_")) return 404;
    if (code.includes("_VAL_")) return 400;
    if (code.includes("_CONFLICT_")) return 409;
    if (code.includes("_BL_")) return 400;
    if (code.includes("_AUTH_")) return 401;
    return 500;
  }

  toResponse(): {
    success: false;
    error: {
      code: SurveyTemplateErrorCode;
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
        timestamp: new Date().toISOString(),
      },
    };
  }
}

// =============================================================================
// TYPE GUARD
// =============================================================================

export function isSurveyTemplateError(
  error: unknown,
): error is SurveyTemplateError {
  return error instanceof SurveyTemplateError;
}

// =============================================================================
// FACTORY FUNCTIONS
// =============================================================================

export function templateNotFoundError(id: string): SurveyTemplateError {
  return new SurveyTemplateError(
    SurveyTemplateErrorCodes.NF_NOT_FOUND,
    "Survey template not found",
    404,
    { templateId: id },
  );
}

export function questionNotFoundError(questionId: string): SurveyTemplateError {
  return new SurveyTemplateError(
    SurveyTemplateErrorCodes.NF_QUESTION_NOT_FOUND,
    "Survey question not found",
    404,
    { questionId },
  );
}

export function codeExistsError(code: string): SurveyTemplateError {
  return new SurveyTemplateError(
    SurveyTemplateErrorCodes.CONFLICT_CODE_EXISTS,
    "A survey template with this code already exists",
    409,
    { code },
  );
}

export function hasResponsesError(
  id: string,
  responseCount: number,
): SurveyTemplateError {
  return new SurveyTemplateError(
    SurveyTemplateErrorCodes.BL_HAS_RESPONSES,
    `Cannot delete template with ${responseCount} responses. Archive instead.`,
    400,
    { templateId: id, responseCount },
  );
}

export function invalidStatusTransitionError(
  currentStatus: string,
  targetStatus: string,
  allowedTransitions: string[],
): SurveyTemplateError {
  return new SurveyTemplateError(
    SurveyTemplateErrorCodes.BL_INVALID_STATUS_TRANSITION,
    `Cannot transition from "${currentStatus}" to "${targetStatus}"`,
    400,
    { currentStatus, targetStatus, allowedTransitions },
  );
}

export function noQuestionsError(id: string): SurveyTemplateError {
  return new SurveyTemplateError(
    SurveyTemplateErrorCodes.BL_NO_QUESTIONS,
    "Cannot activate a survey template with no questions",
    400,
    { templateId: id },
  );
}

export function hasDependentsError(
  questionId: string,
  dependentIds: string[],
): SurveyTemplateError {
  return new SurveyTemplateError(
    SurveyTemplateErrorCodes.BL_HAS_DEPENDENTS,
    "Cannot delete question that other questions depend on",
    400,
    { questionId, dependentIds },
  );
}

export function invalidDateRangeError(): SurveyTemplateError {
  return new SurveyTemplateError(
    SurveyTemplateErrorCodes.VAL_INVALID_DATE_RANGE,
    "End date must be after start date",
    400,
  );
}

export function invalidTargetError(
  targetAudience: string,
): SurveyTemplateError {
  return new SurveyTemplateError(
    SurveyTemplateErrorCodes.VAL_INVALID_TARGET,
    "Required field missing for the specified target audience",
    400,
    { targetAudience },
  );
}

export function invalidTriggerError(): SurveyTemplateError {
  return new SurveyTemplateError(
    SurveyTemplateErrorCodes.VAL_INVALID_TRIGGER,
    "Trigger event is required when auto-trigger is enabled",
    400,
  );
}

export function invalidIncentiveError(): SurveyTemplateError {
  return new SurveyTemplateError(
    SurveyTemplateErrorCodes.VAL_INVALID_INCENTIVE,
    "Incentive type and value are required when incentive is enabled",
    400,
  );
}

export function invalidOptionsError(questionId?: string): SurveyTemplateError {
  return new SurveyTemplateError(
    SurveyTemplateErrorCodes.VAL_INVALID_OPTIONS,
    "Multiple choice and single choice questions require at least 2 options",
    400,
    questionId ? { questionId } : undefined,
  );
}

export function invalidRatingRangeError(
  questionId?: string,
): SurveyTemplateError {
  return new SurveyTemplateError(
    SurveyTemplateErrorCodes.VAL_INVALID_RATING_RANGE,
    "Rating minimum must be less than rating maximum",
    400,
    questionId ? { questionId } : undefined,
  );
}

export function invalidScaleRangeError(
  questionId?: string,
): SurveyTemplateError {
  return new SurveyTemplateError(
    SurveyTemplateErrorCodes.VAL_INVALID_SCALE_RANGE,
    "Scale minimum must be less than scale maximum",
    400,
    questionId ? { questionId } : undefined,
  );
}

export function invalidConditionError(reason: string): SurveyTemplateError {
  return new SurveyTemplateError(
    SurveyTemplateErrorCodes.VAL_INVALID_CONDITION,
    `Invalid show-if condition: ${reason}`,
    400,
  );
}

export function invalidDependencyError(reason: string): SurveyTemplateError {
  return new SurveyTemplateError(
    SurveyTemplateErrorCodes.VAL_INVALID_DEPENDENCY,
    `Invalid question dependency: ${reason}`,
    400,
  );
}
