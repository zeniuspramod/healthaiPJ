/**
 * Department Errors
 * Location: apps/hospital/services/department/department.errors.ts
 * 
 * COMPLIANCE: DISHA - No PII in error messages
 */

// =============================================================================
// ERROR CODES
// =============================================================================

export const DepartmentErrorCodes = {
  // Validation (400)
  VAL_INVALID_INPUT: 'HOSP_DEPT_VAL_INVALID_INPUT',
  VAL_INVALID_PHONE: 'HOSP_DEPT_VAL_INVALID_PHONE',
  VAL_INVALID_CODE: 'HOSP_DEPT_VAL_INVALID_CODE',
  // Not Found (404)
  NF_NOT_FOUND: 'HOSP_DEPT_NF_NOT_FOUND',
  NF_HEAD_NOT_FOUND: 'HOSP_DEPT_NF_HEAD_NOT_FOUND',
  // Conflict (409)
  CONF_DUPLICATE_CODE: 'HOSP_DEPT_CONF_DUPLICATE_CODE',
  CONF_DUPLICATE_NAME: 'HOSP_DEPT_CONF_DUPLICATE_NAME',
  // Business (422)
  BIZ_HAS_STAFF: 'HOSP_DEPT_BIZ_HAS_STAFF',
  BIZ_CANNOT_DEACTIVATE: 'HOSP_DEPT_BIZ_CANNOT_DEACTIVATE',
  // System (500)
  SYS_DATABASE_ERROR: 'HOSP_DEPT_SYS_DATABASE_ERROR',
} as const

export type DepartmentErrorCode = (typeof DepartmentErrorCodes)[keyof typeof DepartmentErrorCodes]

// =============================================================================
// ERROR MESSAGES (NO PII - DISHA Compliance)
// =============================================================================

export const DepartmentErrorMessages: Record<DepartmentErrorCode, string> = {
  [DepartmentErrorCodes.VAL_INVALID_INPUT]: 'Invalid input provided',
  [DepartmentErrorCodes.VAL_INVALID_PHONE]: 'Invalid mobile number format',
  [DepartmentErrorCodes.VAL_INVALID_CODE]: 'Invalid department code format',
  [DepartmentErrorCodes.NF_NOT_FOUND]: 'Department not found',
  [DepartmentErrorCodes.NF_HEAD_NOT_FOUND]: 'Head of department not found',
  [DepartmentErrorCodes.CONF_DUPLICATE_CODE]: 'Department code already exists',
  [DepartmentErrorCodes.CONF_DUPLICATE_NAME]: 'Department name already exists',
  [DepartmentErrorCodes.BIZ_HAS_STAFF]: 'Cannot delete department with assigned staff',
  [DepartmentErrorCodes.BIZ_CANNOT_DEACTIVATE]: 'Cannot deactivate department with active staff',
  [DepartmentErrorCodes.SYS_DATABASE_ERROR]: 'Database operation failed',
}

// =============================================================================
// ERROR CLASS
// =============================================================================

export class DepartmentError extends Error {
  public readonly code: DepartmentErrorCode
  public readonly statusCode: number
  public readonly details?: Record<string, unknown>
  public readonly timestamp: Date

  constructor(
    code: DepartmentErrorCode,
    message?: string,
    details?: Record<string, unknown>
  ) {
    super(message || DepartmentErrorMessages[code])
    this.name = 'DepartmentError'
    this.code = code
    this.statusCode = this.getStatusCode(code)
    this.details = details
    this.timestamp = new Date()
    Error.captureStackTrace(this, this.constructor)
  }

  private getStatusCode(code: DepartmentErrorCode): number {
    if (code.includes('_VAL_')) return 400
    if (code.includes('_NF_')) return 404
    if (code.includes('_CONF_')) return 409
    if (code.includes('_BIZ_')) return 422
    return 500
  }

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

// =============================================================================
// FACTORY FUNCTIONS
// =============================================================================

export function departmentNotFoundError(id?: string): DepartmentError {
  return new DepartmentError(
    DepartmentErrorCodes.NF_NOT_FOUND,
    'Department not found',
    id ? { id } : undefined
  )
}

export function departmentDuplicateCodeError(): DepartmentError {
  return new DepartmentError(DepartmentErrorCodes.CONF_DUPLICATE_CODE)
}

export function departmentDuplicateNameError(): DepartmentError {
  return new DepartmentError(DepartmentErrorCodes.CONF_DUPLICATE_NAME)
}

export function departmentHasStaffError(staffCount: number): DepartmentError {
  return new DepartmentError(
    DepartmentErrorCodes.BIZ_HAS_STAFF,
    `Cannot delete department with ${staffCount} assigned staff members`,
    { staffCount }
  )
}

export function departmentHeadNotFoundError(): DepartmentError {
  return new DepartmentError(DepartmentErrorCodes.NF_HEAD_NOT_FOUND)
}

// =============================================================================
// TYPE GUARD
// =============================================================================

export function isDepartmentError(error: unknown): error is DepartmentError {
  return error instanceof DepartmentError
}
