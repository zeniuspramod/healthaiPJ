/**
 * Role Errors
 * Location: apps/hospital/services/role/role.errors.ts
 * Requirements: 7.8, 7.9
 * COMPLIANCE: DISHA - No PII in error messages
 */

// ============================================================================
// ERROR CODES
// ============================================================================

export const RoleErrorCodes = {
  // Validation (400)
  VAL_INVALID_INPUT: 'HOSP_ROLE_VAL_INVALID_INPUT',
  VAL_INVALID_NAME: 'HOSP_ROLE_VAL_INVALID_NAME',
  VAL_MISSING_PERMISSIONS: 'HOSP_ROLE_VAL_MISSING_PERMISSIONS',
  // Not Found (404)
  NF_NOT_FOUND: 'HOSP_ROLE_NF_NOT_FOUND',
  NF_PERMISSION_NOT_FOUND: 'HOSP_ROLE_NF_PERMISSION_NOT_FOUND',
  NF_SOURCE_ROLE_NOT_FOUND: 'HOSP_ROLE_NF_SOURCE_ROLE_NOT_FOUND',
  // Conflict (409)
  CONF_DUPLICATE_NAME: 'HOSP_ROLE_CONF_DUPLICATE_NAME',
  // Business (422)
  BIZ_SYSTEM_ROLE_DELETE: 'HOSP_ROLE_BIZ_SYSTEM_ROLE_DELETE',
  BIZ_SYSTEM_ROLE_MODIFY: 'HOSP_ROLE_BIZ_SYSTEM_ROLE_MODIFY',
  BIZ_ROLE_HAS_USERS: 'HOSP_ROLE_BIZ_ROLE_HAS_USERS',
  BIZ_CANNOT_CLONE_INACTIVE: 'HOSP_ROLE_BIZ_CANNOT_CLONE_INACTIVE',
  // System (500)
  SYS_DATABASE_ERROR: 'HOSP_ROLE_SYS_DATABASE_ERROR',
  SYS_UNEXPECTED: 'HOSP_ROLE_SYS_UNEXPECTED',
} as const

export type RoleErrorCode = (typeof RoleErrorCodes)[keyof typeof RoleErrorCodes]

// ============================================================================
// ERROR MESSAGES (NO PII - DISHA Compliance)
// ============================================================================

const ERROR_MESSAGES: Record<RoleErrorCode, string> = {
  [RoleErrorCodes.VAL_INVALID_INPUT]: 'Invalid input provided',
  [RoleErrorCodes.VAL_INVALID_NAME]: 'Role name must be lowercase with underscores only',
  [RoleErrorCodes.VAL_MISSING_PERMISSIONS]: 'At least one permission must be assigned',
  [RoleErrorCodes.NF_NOT_FOUND]: 'Role not found',
  [RoleErrorCodes.NF_PERMISSION_NOT_FOUND]: 'One or more permissions not found',
  [RoleErrorCodes.NF_SOURCE_ROLE_NOT_FOUND]: 'Source role for cloning not found',
  [RoleErrorCodes.CONF_DUPLICATE_NAME]: 'A role with this name already exists',
  [RoleErrorCodes.BIZ_SYSTEM_ROLE_DELETE]: 'System roles cannot be deleted',
  [RoleErrorCodes.BIZ_SYSTEM_ROLE_MODIFY]: 'System role name cannot be modified',
  [RoleErrorCodes.BIZ_ROLE_HAS_USERS]: 'Cannot delete role that is assigned to users',
  [RoleErrorCodes.BIZ_CANNOT_CLONE_INACTIVE]: 'Cannot clone an inactive role',
  [RoleErrorCodes.SYS_DATABASE_ERROR]: 'Database operation failed',
  [RoleErrorCodes.SYS_UNEXPECTED]: 'An unexpected error occurred',
}

// ============================================================================
// ERROR CLASS
// ============================================================================

export class RoleError extends Error {
  public readonly code: RoleErrorCode
  public readonly statusCode: number
  public readonly details?: Record<string, unknown>
  public readonly timestamp: Date

  constructor(
    code: RoleErrorCode,
    message?: string,
    details?: Record<string, unknown>
  ) {
    super(message || ERROR_MESSAGES[code])
    this.name = 'RoleError'
    this.code = code
    this.statusCode = this.getStatusCode(code)
    this.details = details
    this.timestamp = new Date()
    Error.captureStackTrace(this, this.constructor)
  }

  private getStatusCode(code: RoleErrorCode): number {
    if (code.includes('_VAL_')) return 400
    if (code.includes('_NF_')) return 404
    if (code.includes('_CONF_')) return 409
    if (code.includes('_BIZ_')) return 422
    return 500
  }

  toResponse(): {
    success: false
    error: {
      code: RoleErrorCode
      message: string
      details?: Record<string, unknown>
      timestamp: string
    }
  } {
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
// FACTORY FUNCTIONS
// ============================================================================

export function roleNotFoundError(id: string): RoleError {
  return new RoleError(RoleErrorCodes.NF_NOT_FOUND, undefined, { roleId: id })
}

export function roleDuplicateNameError(name: string): RoleError {
  return new RoleError(RoleErrorCodes.CONF_DUPLICATE_NAME, undefined, { name })
}

export function systemRoleDeleteError(): RoleError {
  return new RoleError(RoleErrorCodes.BIZ_SYSTEM_ROLE_DELETE)
}

export function systemRoleModifyError(): RoleError {
  return new RoleError(RoleErrorCodes.BIZ_SYSTEM_ROLE_MODIFY)
}

export function roleHasUsersError(userCount: number): RoleError {
  return new RoleError(
    RoleErrorCodes.BIZ_ROLE_HAS_USERS,
    `Cannot delete role that is assigned to ${userCount} user(s)`,
    { userCount }
  )
}

export function permissionNotFoundError(permissionIds: string[]): RoleError {
  return new RoleError(RoleErrorCodes.NF_PERMISSION_NOT_FOUND, undefined, {
    invalidPermissionIds: permissionIds,
  })
}

export function sourceRoleNotFoundError(sourceRoleId: string): RoleError {
  return new RoleError(RoleErrorCodes.NF_SOURCE_ROLE_NOT_FOUND, undefined, {
    sourceRoleId,
  })
}

export function cannotCloneInactiveRoleError(): RoleError {
  return new RoleError(RoleErrorCodes.BIZ_CANNOT_CLONE_INACTIVE)
}

// ============================================================================
// TYPE GUARD
// ============================================================================

export function isRoleError(error: unknown): error is RoleError {
  return error instanceof RoleError
}
