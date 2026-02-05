/**
 * Hospital Portal - Error Handler
 *
 * PURPOSE: Consistent error handling for hospital services
 * Provides standardized error responses and error classes
 *
 * Requirements: 12.2 (Error Handling)
 */

// ============================================================================
// BASE ERROR CLASS
// ============================================================================

/**
 * Base error class for all hospital service errors
 */
export class HospitalServiceError extends Error {
  public readonly code: string
  public readonly statusCode: number
  public readonly details?: Record<string, unknown>
  public readonly timestamp: Date

  constructor(
    code: string,
    message: string,
    statusCode: number = 500,
    details?: Record<string, unknown>
  ) {
    super(message)
    this.name = 'HospitalServiceError'
    this.code = code
    this.statusCode = statusCode
    this.details = details
    this.timestamp = new Date()

    Error.captureStackTrace(this, this.constructor)
  }

  /**
   * Convert error to API response format
   */
  toResponse(): {
    success: false
    error: {
      code: string
      message: string
      details?: Record<string, unknown>
      timestamp: string
    }
  } {
    return {
      success: false as const,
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
// COMMON ERROR TYPES
// ============================================================================

/**
 * Not Found Error (404)
 */
export class NotFoundError extends HospitalServiceError {
  constructor(resource: string, id?: string, details?: Record<string, unknown>) {
    const message = id ? `${resource} with ID ${id} not found` : `${resource} not found`
    super(`HOSP_${resource.toUpperCase()}_NF_NOT_FOUND`, message, 404, details)
    this.name = 'NotFoundError'
  }
}

/**
 * Validation Error (400)
 */
export class ValidationError extends HospitalServiceError {
  constructor(
    resource: string,
    field: string,
    message: string,
    details?: Record<string, unknown>
  ) {
    super(`HOSP_${resource.toUpperCase()}_VAL_INVALID`, message, 400, { field, ...details })
    this.name = 'ValidationError'
  }
}

/**
 * Duplicate Error (409)
 */
export class DuplicateError extends HospitalServiceError {
  constructor(resource: string, field: string, value?: string) {
    const message = value
      ? `${resource} with ${field} "${value}" already exists`
      : `${resource} with this ${field} already exists`
    super(`HOSP_${resource.toUpperCase()}_VAL_DUPLICATE`, message, 409, { field })
    this.name = 'DuplicateError'
  }
}

/**
 * Authorization Error (403)
 */
export class AuthorizationError extends HospitalServiceError {
  constructor(resource: string, action: string, details?: Record<string, unknown>) {
    super(
      `HOSP_${resource.toUpperCase()}_AUTH_DENIED`,
      `Not authorized to ${action} ${resource}`,
      403,
      details
    )
    this.name = 'AuthorizationError'
  }
}

/**
 * Constraint Error (400) - for business rule violations
 */
export class ConstraintError extends HospitalServiceError {
  constructor(resource: string, constraint: string, message: string) {
    super(`HOSP_${resource.toUpperCase()}_CONSTRAINT_${constraint}`, message, 400)
    this.name = 'ConstraintError'
  }
}

/**
 * Database Error (500)
 */
export class DatabaseError extends HospitalServiceError {
  constructor(resource: string, operation: string, originalError?: Error) {
    super(
      `HOSP_${resource.toUpperCase()}_SYS_DATABASE`,
      `Database error during ${operation} on ${resource}`,
      500,
      { originalError: originalError?.message }
    )
    this.name = 'DatabaseError'
  }
}

// ============================================================================
// ERROR HANDLING UTILITIES
// ============================================================================

/**
 * Type guard to check if error is a HospitalServiceError
 */
export function isHospitalServiceError(error: unknown): error is HospitalServiceError {
  return error instanceof HospitalServiceError
}

/**
 * Convert any error to a standardized API response
 */
export function errorToResponse(error: unknown): {
  success: false
  error: {
    code: string
    message: string
    details?: Record<string, unknown>
    timestamp: string
  }
} {
  if (isHospitalServiceError(error)) {
    return error.toResponse()
  }

  // Handle Zod validation errors
  if (error && typeof error === 'object' && 'issues' in error) {
    const zodError = error as { issues: Array<{ path: string[]; message: string }> }
    return {
      success: false as const,
      error: {
        code: 'HOSP_VALIDATION_ERROR',
        message: 'Validation failed',
        details: {
          issues: zodError.issues.map((issue) => ({
            field: issue.path.join('.'),
            message: issue.message,
          })),
        },
        timestamp: new Date().toISOString(),
      },
    }
  }

  // Handle generic errors
  const message = error instanceof Error ? error.message : 'An unexpected error occurred'
  return {
    success: false as const,
    error: {
      code: 'HOSP_SYS_UNEXPECTED',
      message,
      timestamp: new Date().toISOString(),
    },
  }
}

/**
 * Get HTTP status code from error
 */
export function getErrorStatusCode(error: unknown): number {
  if (isHospitalServiceError(error)) {
    return error.statusCode
  }

  // Handle Zod validation errors
  if (error && typeof error === 'object' && 'issues' in error) {
    return 400
  }

  return 500
}

/**
 * Create a JSON Response from an error
 */
export function createErrorResponse(error: unknown): Response {
  const statusCode = getErrorStatusCode(error)
  const body = errorToResponse(error)

  return new Response(JSON.stringify(body), {
    status: statusCode,
    headers: { 'Content-Type': 'application/json' },
  })
}

// ============================================================================
// ERROR FACTORY HELPERS
// ============================================================================

/**
 * Create a domain-specific error factory
 * Use this to create error classes for each domain
 *
 * @example
 * const DepartmentErrors = createErrorFactory('Department')
 * throw DepartmentErrors.notFound('dept-123')
 * throw DepartmentErrors.duplicate('code', 'CARDIO')
 */
export function createErrorFactory(resource: string) {
  return {
    notFound: (id?: string, details?: Record<string, unknown>) =>
      new NotFoundError(resource, id, details),

    validation: (field: string, message: string, details?: Record<string, unknown>) =>
      new ValidationError(resource, field, message, details),

    duplicate: (field: string, value?: string) => new DuplicateError(resource, field, value),

    unauthorized: (action: string, details?: Record<string, unknown>) =>
      new AuthorizationError(resource, action, details),

    constraint: (constraint: string, message: string) =>
      new ConstraintError(resource, constraint, message),

    database: (operation: string, originalError?: Error) =>
      new DatabaseError(resource, operation, originalError),
  }
}
