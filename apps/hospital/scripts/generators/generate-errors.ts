/**
 * Errors Generator
 * Generates {domain}.errors.ts following template patterns
 * MAX LINES: 150
 * COMPLIANCE: DISHA - No PII in error messages
 */

import { GeneratorConfig, FILE_LIMITS } from './types';
import { writeFile } from './utils';

export function generateErrors(config: GeneratorConfig, outputPath: string): boolean {
  const { pascalName, upperName, camelName } = config;

  const content = `/**
 * ${pascalName} Errors
 * Auto-generated - DO NOT EDIT DIRECTLY
 * Location: apps/hospital/services/${config.name}/${config.name}.errors.ts
 * COMPLIANCE: DISHA - No PII in error messages
 */

// Error Codes
export const ${pascalName}ErrorCodes = {
  // Validation (400)
  VAL_INVALID_INPUT: 'HOSP_${upperName}_VAL_INVALID_INPUT',
  VAL_MISSING_REQUIRED: 'HOSP_${upperName}_VAL_MISSING_REQUIRED',
  VAL_INVALID_PHONE: 'HOSP_${upperName}_VAL_INVALID_PHONE',
  VAL_INVALID_AADHAAR: 'HOSP_${upperName}_VAL_INVALID_AADHAAR',
  // Not Found (404)
  NF_NOT_FOUND: 'HOSP_${upperName}_NF_NOT_FOUND',
  NF_TENANT_NOT_FOUND: 'HOSP_${upperName}_NF_TENANT_NOT_FOUND',
  // Conflict (409)
  CONF_DUPLICATE: 'HOSP_${upperName}_CONF_DUPLICATE',
  CONF_ALREADY_EXISTS: 'HOSP_${upperName}_CONF_ALREADY_EXISTS',
  // Business (422)
  BIZ_INVALID_STATE: 'HOSP_${upperName}_BIZ_INVALID_STATE',
  BIZ_OPERATION_NOT_ALLOWED: 'HOSP_${upperName}_BIZ_OPERATION_NOT_ALLOWED',
  // System (500)
  SYS_DATABASE_ERROR: 'HOSP_${upperName}_SYS_DATABASE_ERROR',
  SYS_UNEXPECTED: 'HOSP_${upperName}_SYS_UNEXPECTED',
} as const

export type ${pascalName}ErrorCode = typeof ${pascalName}ErrorCodes[keyof typeof ${pascalName}ErrorCodes]

// Error Messages (NO PII - DISHA Compliance)
export const ${pascalName}ErrorMessages: Record<${pascalName}ErrorCode, string> = {
  [${pascalName}ErrorCodes.VAL_INVALID_INPUT]: 'Invalid input provided',
  [${pascalName}ErrorCodes.VAL_MISSING_REQUIRED]: 'Required field is missing',
  [${pascalName}ErrorCodes.VAL_INVALID_PHONE]: 'Invalid mobile number format',
  [${pascalName}ErrorCodes.VAL_INVALID_AADHAAR]: 'Invalid Aadhaar format',
  [${pascalName}ErrorCodes.NF_NOT_FOUND]: '${pascalName} not found',
  [${pascalName}ErrorCodes.NF_TENANT_NOT_FOUND]: 'Hospital tenant not found',
  [${pascalName}ErrorCodes.CONF_DUPLICATE]: '${pascalName} already exists',
  [${pascalName}ErrorCodes.CONF_ALREADY_EXISTS]: 'A ${config.name} with this identifier already exists',
  [${pascalName}ErrorCodes.BIZ_INVALID_STATE]: 'Operation not allowed in current state',
  [${pascalName}ErrorCodes.BIZ_OPERATION_NOT_ALLOWED]: 'This operation is not allowed',
  [${pascalName}ErrorCodes.SYS_DATABASE_ERROR]: 'Database operation failed',
  [${pascalName}ErrorCodes.SYS_UNEXPECTED]: 'An unexpected error occurred',
}

// Error Class
export class ${pascalName}Error extends Error {
  public readonly code: ${pascalName}ErrorCode
  public readonly statusCode: number
  public readonly details?: Record<string, unknown>
  public readonly timestamp: Date

  constructor(code: ${pascalName}ErrorCode, message?: string, details?: Record<string, unknown>) {
    super(message || ${pascalName}ErrorMessages[code])
    this.name = '${pascalName}Error'
    this.code = code
    this.statusCode = this.getStatusCode(code)
    this.details = details
    this.timestamp = new Date()
    Error.captureStackTrace(this, this.constructor)
  }

  private getStatusCode(code: ${pascalName}ErrorCode): number {
    if (code.includes('_VAL_')) return 400
    if (code.includes('_AUTH_')) return 401
    if (code.includes('_PERM_')) return 403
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

// Factory Functions
export function ${camelName}NotFoundError(id: string): ${pascalName}Error {
  return new ${pascalName}Error(${pascalName}ErrorCodes.NF_NOT_FOUND, \`${pascalName} with ID \${id} not found\`, { id })
}

export function ${camelName}DuplicateError(field: string): ${pascalName}Error {
  return new ${pascalName}Error(${pascalName}ErrorCodes.CONF_DUPLICATE, \`${pascalName} with this \${field} already exists\`, { field })
}

export function ${camelName}ValidationError(field: string, message: string): ${pascalName}Error {
  return new ${pascalName}Error(${pascalName}ErrorCodes.VAL_INVALID_INPUT, message, { field })
}

// Type Guards
export function is${pascalName}Error(error: unknown): error is ${pascalName}Error {
  return error instanceof ${pascalName}Error
}
`;

  return writeFile(outputPath, content, FILE_LIMITS.errors);
}
