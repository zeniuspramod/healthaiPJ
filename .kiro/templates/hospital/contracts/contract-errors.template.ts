/**
 * Hospital Portal - Contract Errors Template
 *
 * PURPOSE: Define standardized error codes and messages for a domain
 * Provides consistent error handling across the application
 *
 * PRINCIPLES:
 * - Structured: Error codes follow a pattern
 * - Typed: Full TypeScript support
 * - Traceable: Each error has a unique code
 * - User-Friendly: Messages are clear and actionable
 *
 * FILE NAMING: {domain}.errors.ts
 * LOCATION: packages/services/src/hospital/{domain}/{domain}.errors.ts
 * MAX LINES: 150
 */

// ============================================================================
// SECTION 1: ERROR CODE PATTERN
// ============================================================================

/**
 * Error Code Pattern: HOSP_{DOMAIN}_{CATEGORY}_{SPECIFIC}
 *
 * Categories:
 * - VAL: Validation errors (400)
 * - AUTH: Authentication errors (401)
 * - PERM: Permission errors (403)
 * - NF: Not found errors (404)
 * - CONF: Conflict errors (409)
 * - BIZ: Business rule errors (422)
 * - SYS: System errors (500)
 *
 * Examples:
 * - HOSP_PATIENT_VAL_PHONE: Invalid phone number
 * - HOSP_PATIENT_NF_ID: Patient not found
 * - HOSP_PATIENT_CONF_DUPLICATE: Duplicate patient
 */

// ============================================================================
// SECTION 2: ERROR CODES ENUM
// Replace [DOMAIN] with actual domain (e.g., PATIENT)
// ============================================================================

export const _Domain_ErrorCodes = {
  // Validation Errors (400)
  VAL_INVALID_INPUT: 'HOSP_[DOMAIN]_VAL_INVALID_INPUT',
  VAL_MISSING_REQUIRED: 'HOSP_[DOMAIN]_VAL_MISSING_REQUIRED',
  VAL_INVALID_PHONE: 'HOSP_[DOMAIN]_VAL_INVALID_PHONE',
  VAL_INVALID_AADHAAR: 'HOSP_[DOMAIN]_VAL_INVALID_AADHAAR',
  VAL_INVALID_ABHA: 'HOSP_[DOMAIN]_VAL_INVALID_ABHA',

  // Not Found Errors (404)
  NF_NOT_FOUND: 'HOSP_[DOMAIN]_NF_NOT_FOUND',
  NF_TENANT_NOT_FOUND: 'HOSP_[DOMAIN]_NF_TENANT_NOT_FOUND',

  // Conflict Errors (409)
  CONF_DUPLICATE: 'HOSP_[DOMAIN]_CONF_DUPLICATE',
  CONF_ALREADY_EXISTS: 'HOSP_[DOMAIN]_CONF_ALREADY_EXISTS',

  // Business Rule Errors (422)
  BIZ_INVALID_STATE: 'HOSP_[DOMAIN]_BIZ_INVALID_STATE',
  BIZ_OPERATION_NOT_ALLOWED: 'HOSP_[DOMAIN]_BIZ_OPERATION_NOT_ALLOWED',

  // System Errors (500)
  SYS_DATABASE_ERROR: 'HOSP_[DOMAIN]_SYS_DATABASE_ERROR',
  SYS_UNEXPECTED: 'HOSP_[DOMAIN]_SYS_UNEXPECTED',
} as const

export type _Domain_ErrorCode = typeof _Domain_ErrorCodes[keyof typeof _Domain_ErrorCodes]

// ============================================================================
// SECTION 3: ERROR MESSAGES
// ============================================================================

export const _Domain_ErrorMessages: Record<_Domain_ErrorCode, string> = {
  [_Domain_ErrorCodes.VAL_INVALID_INPUT]: 'Invalid input provided',
  [_Domain_ErrorCodes.VAL_MISSING_REQUIRED]: 'Required field is missing',
  [_Domain_ErrorCodes.VAL_INVALID_PHONE]: 'Invalid Indian mobile number. Must be 10 digits starting with 6-9',
  [_Domain_ErrorCodes.VAL_INVALID_AADHAAR]: 'Invalid Aadhaar number. Must be 12 digits',
  [_Domain_ErrorCodes.VAL_INVALID_ABHA]: 'Invalid ABHA number. Must be 14 digits',
  [_Domain_ErrorCodes.NF_NOT_FOUND]: '[Domain] not found',
  [_Domain_ErrorCodes.NF_TENANT_NOT_FOUND]: 'Hospital tenant not found',
  [_Domain_ErrorCodes.CONF_DUPLICATE]: '[Domain] already exists',
  [_Domain_ErrorCodes.CONF_ALREADY_EXISTS]: 'A [domain] with this identifier already exists',
  [_Domain_ErrorCodes.BIZ_INVALID_STATE]: 'Operation not allowed in current state',
  [_Domain_ErrorCodes.BIZ_OPERATION_NOT_ALLOWED]: 'This operation is not allowed',
  [_Domain_ErrorCodes.SYS_DATABASE_ERROR]: 'Database operation failed',
  [_Domain_ErrorCodes.SYS_UNEXPECTED]: 'An unexpected error occurred',
}

// ============================================================================
// SECTION 4: CUSTOM ERROR CLASS
// ============================================================================

/**
 * Base error class for [Domain] errors
 * Provides structured error information for API responses
 */
export class _Domain_Error extends Error {
  public readonly code: _Domain_ErrorCode
  public readonly statusCode: number
  public readonly details?: Record<string, unknown>
  public readonly timestamp: Date

  constructor(
    code: _Domain_ErrorCode,
    message?: string,
    details?: Record<string, unknown>
  ) {
    super(message || _Domain_ErrorMessages[code])
    this.name = '_Domain_Error'
    this.code = code
    this.statusCode = this.getStatusCode(code)
    this.details = details
    this.timestamp = new Date()

    // Maintains proper stack trace for where error was thrown
    Error.captureStackTrace(this, this.constructor)
  }

  /**
   * Map error code to HTTP status code
   */
  private getStatusCode(code: _Domain_ErrorCode): number {
    if (code.includes('_VAL_')) return 400
    if (code.includes('_AUTH_')) return 401
    if (code.includes('_PERM_')) return 403
    if (code.includes('_NF_')) return 404
    if (code.includes('_CONF_')) return 409
    if (code.includes('_BIZ_')) return 422
    return 500
  }

  /**
   * Convert to API response format
   */
  toResponse() {
    return {
      success: false,
      error: {
        code: this.code,
        message: this.message,
        details: this.details,
        timestamp: this.timestamp.toISOString(),
      },
    }
  }
}

// ============================================================================
// SECTION 5: ERROR FACTORY FUNCTIONS
// ============================================================================

/**
 * Create a not found error
 */
export function _domain_NotFoundError(id: string): _Domain_Error {
  return new _Domain_Error(
    _Domain_ErrorCodes.NF_NOT_FOUND,
    `[Domain] with ID ${id} not found`,
    { id }
  )
}

/**
 * Create a duplicate error
 */
export function _domain_DuplicateError(field: string, value: string): _Domain_Error {
  return new _Domain_Error(
    _Domain_ErrorCodes.CONF_DUPLICATE,
    `[Domain] with ${field} '${value}' already exists`,
    { field, value }
  )
}

/**
 * Create a validation error
 */
export function _domain_ValidationError(
  field: string,
  message: string
): _Domain_Error {
  return new _Domain_Error(
    _Domain_ErrorCodes.VAL_INVALID_INPUT,
    message,
    { field }
  )
}

/**
 * Create a business rule error
 */
export function _domain_BusinessError(message: string): _Domain_Error {
  return new _Domain_Error(
    _Domain_ErrorCodes.BIZ_OPERATION_NOT_ALLOWED,
    message
  )
}

// ============================================================================
// SECTION 6: ERROR TYPE GUARDS
// ============================================================================

/**
 * Check if error is a [Domain] error
 */
export function is_Domain_Error(error: unknown): error is _Domain_Error {
  return error instanceof _Domain_Error
}

/**
 * Check if error is a not found error
 */
export function isNotFoundError(error: unknown): boolean {
  return is_Domain_Error(error) && error.code.includes('_NF_')
}

/**
 * Check if error is a validation error
 */
export function isValidationError(error: unknown): boolean {
  return is_Domain_Error(error) && error.code.includes('_VAL_')
}

// ============================================================================
// TEMPLATE USAGE CHECKLIST
// ============================================================================
/*
[ ] Replace [DOMAIN] with actual domain in UPPERCASE (e.g., PATIENT)
[ ] Replace [Domain] with actual domain in PascalCase (e.g., Patient)
[ ] Replace [domain] with actual domain in lowercase (e.g., patient)
[ ] Replace _Domain_ with actual domain in PascalCase
[ ] Replace _domain_ with actual domain in camelCase
[ ] Add domain-specific error codes
[ ] Add domain-specific error messages
[ ] Add domain-specific factory functions
[ ] Keep file under 150 lines
*/
