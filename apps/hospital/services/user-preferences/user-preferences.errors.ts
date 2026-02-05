/**
 * Hospital Portal - User Preferences Errors
 *
 * PURPOSE: Define standardized error codes and messages for user preferences
 */

// ============================================================================
// SECTION 1: ERROR CODES ENUM
// ============================================================================

export const UserPreferencesErrorCodes = {
  // Validation Errors (400)
  VAL_INVALID_INPUT: 'HOSP_USER_PREFS_VAL_INVALID_INPUT',
  VAL_INVALID_THEME_MODE: 'HOSP_USER_PREFS_VAL_INVALID_THEME_MODE',
  VAL_INVALID_FONT_SIZE: 'HOSP_USER_PREFS_VAL_INVALID_FONT_SIZE',
  VAL_INVALID_DENSITY: 'HOSP_USER_PREFS_VAL_INVALID_DENSITY',

  // Not Found Errors (404)
  NF_NOT_FOUND: 'HOSP_USER_PREFS_NF_NOT_FOUND',
  NF_USER_NOT_FOUND: 'HOSP_USER_PREFS_NF_USER_NOT_FOUND',

  // System Errors (500)
  SYS_DATABASE_ERROR: 'HOSP_USER_PREFS_SYS_DATABASE_ERROR',
  SYS_UNEXPECTED: 'HOSP_USER_PREFS_SYS_UNEXPECTED',
} as const

export type UserPreferencesErrorCode =
  (typeof UserPreferencesErrorCodes)[keyof typeof UserPreferencesErrorCodes]

// ============================================================================
// SECTION 2: ERROR MESSAGES
// ============================================================================

export const UserPreferencesErrorMessages: Record<UserPreferencesErrorCode, string> = {
  [UserPreferencesErrorCodes.VAL_INVALID_INPUT]: 'Invalid input provided',
  [UserPreferencesErrorCodes.VAL_INVALID_THEME_MODE]: 'Invalid theme mode',
  [UserPreferencesErrorCodes.VAL_INVALID_FONT_SIZE]: 'Invalid font size',
  [UserPreferencesErrorCodes.VAL_INVALID_DENSITY]: 'Invalid density setting',
  [UserPreferencesErrorCodes.NF_NOT_FOUND]: 'User preferences not found',
  [UserPreferencesErrorCodes.NF_USER_NOT_FOUND]: 'User not found',
  [UserPreferencesErrorCodes.SYS_DATABASE_ERROR]: 'Database operation failed',
  [UserPreferencesErrorCodes.SYS_UNEXPECTED]: 'An unexpected error occurred',
}

// ============================================================================
// SECTION 3: CUSTOM ERROR CLASS
// ============================================================================

export class UserPreferencesError extends Error {
  public readonly code: UserPreferencesErrorCode
  public readonly statusCode: number
  public readonly details?: Record<string, unknown>
  public readonly timestamp: Date

  constructor(
    code: UserPreferencesErrorCode,
    message?: string,
    details?: Record<string, unknown>
  ) {
    super(message || UserPreferencesErrorMessages[code])
    this.name = 'UserPreferencesError'
    this.code = code
    this.statusCode = this.getStatusCode(code)
    this.details = details
    this.timestamp = new Date()

    Error.captureStackTrace(this, this.constructor)
  }

  private getStatusCode(code: UserPreferencesErrorCode): number {
    if (code.includes('_VAL_')) return 400
    if (code.includes('_NF_')) return 404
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

// ============================================================================
// SECTION 4: ERROR FACTORY FUNCTIONS
// ============================================================================

export function userPreferencesNotFoundError(userId: string): UserPreferencesError {
  return new UserPreferencesError(
    UserPreferencesErrorCodes.NF_NOT_FOUND,
    `User preferences for user ${userId} not found`,
    { userId }
  )
}

export function userPreferencesValidationError(
  field: string,
  message: string
): UserPreferencesError {
  return new UserPreferencesError(
    UserPreferencesErrorCodes.VAL_INVALID_INPUT,
    message,
    { field }
  )
}

// ============================================================================
// SECTION 5: ERROR TYPE GUARDS
// ============================================================================

export function isUserPreferencesError(
  error: unknown
): error is UserPreferencesError {
  return error instanceof UserPreferencesError
}
