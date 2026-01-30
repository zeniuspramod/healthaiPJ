/**
 * API Utilities for Platform Configuration and Logging
 * Provides standardized error handling, logging, and configuration management
 */

import { NextResponse } from 'next/server'
import { TenantConfigService, AuditService } from '@healthai/services'

// ============================================
// CONFIGURATION CONSTANTS
// ============================================

export interface ApiConfig {
  // File upload limits
  maxFileSize: number
  allowedFileTypes: string[]
  
  // Pagination defaults
  defaultPageSize: number
  maxPageSize: number
  
  // Tax and pricing
  defaultTaxRate: number
  
  // Timeouts and limits
  defaultTimeout: number
  maxRetries: number
  
  // Cache settings
  cacheMaxAge: number
}

/**
 * Get platform configuration with fallback defaults
 */
export async function getApiConfig(tenantId?: string): Promise<ApiConfig> {
  let config: ApiConfig = {
    // Default configuration values
    maxFileSize: 10 * 1024 * 1024, // 10MB
    allowedFileTypes: ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'],
    defaultPageSize: 50,
    maxPageSize: 100,
    defaultTaxRate: 0.05, // 5%
    defaultTimeout: 30000, // 30 seconds
    maxRetries: 3,
    cacheMaxAge: 24 * 60 * 60 * 1000, // 24 hours
  }

  if (tenantId) {
    try {
      const tenantConfig = await TenantConfigService.getConfig(tenantId)
      if (tenantConfig) {
        // Override defaults with tenant-specific configuration
        // These could be stored in tenant config or environment variables
        config = {
          ...config,
          // Add tenant-specific overrides here when available
        }
      }
    } catch (error) {
      // Log error but continue with defaults
      await logError('CONFIG_FETCH_ERROR', error, { tenantId })
    }
  }

  return config
}

// ============================================
// LOGGING UTILITIES
// ============================================

export interface LogContext {
  tenantId?: string
  userId?: string
  action?: string
  entityType?: string
  entityId?: string
  ipAddress?: string
  userAgent?: string
  [key: string]: any
}

/**
 * Standardized error logging with platform audit service
 */
export async function logError(
  action: string,
  error: any,
  context: LogContext = {}
): Promise<void> {
  try {
    const errorMessage = error instanceof Error ? error.message : String(error)
    const errorStack = error instanceof Error ? error.stack : undefined

    // Console logging for development
    console.error(`[${action}]`, {
      message: errorMessage,
      stack: errorStack,
      context,
      timestamp: new Date().toISOString(),
    })

    // Platform audit logging if user context is available
    if (context.userId && context.tenantId) {
      await AuditService.logAction(
        context.userId,
        action,
        context.entityType || 'api_error',
        context.entityId || 'unknown',
        {
          beforeState: { error: errorMessage, stack: errorStack },
          afterState: context,
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
          severity: 'critical',
        }
      )
    }
  } catch (loggingError) {
    // Fallback to console if audit logging fails
    console.error('[LOGGING_ERROR]', loggingError)
    console.error('[ORIGINAL_ERROR]', error)
  }
}

/**
 * Standardized info logging
 */
export async function logInfo(
  action: string,
  message: string,
  context: LogContext = {}
): Promise<void> {
  try {
    console.log(`[${action}]`, {
      message,
      context,
      timestamp: new Date().toISOString(),
    })

    // Platform audit logging for important actions
    if (context.userId && context.tenantId && context.entityType) {
      await AuditService.logAction(
        context.userId,
        action,
        context.entityType,
        context.entityId || 'unknown',
        {
          afterState: { message, ...context },
          ipAddress: context.ipAddress,
          userAgent: context.userAgent,
          severity: 'info',
        }
      )
    }
  } catch (loggingError) {
    console.error('[LOGGING_ERROR]', loggingError)
  }
}

// ============================================
// ERROR RESPONSE UTILITIES
// ============================================

export interface ApiError {
  code: string
  message: string
  details?: any
  statusCode: number
}

/**
 * Standardized error response format
 */
export function createErrorResponse(
  error: ApiError | string,
  statusCode: number = 500
): NextResponse {
  if (typeof error === 'string') {
    return NextResponse.json(
      {
        error: error,
        code: 'INTERNAL_ERROR',
        timestamp: new Date().toISOString(),
      },
      { status: statusCode }
    )
  }

  return NextResponse.json(
    {
      error: error.message,
      code: error.code,
      details: error.details,
      timestamp: new Date().toISOString(),
    },
    { status: error.statusCode || statusCode }
  )
}

/**
 * Standardized success response format
 */
export function createSuccessResponse(
  data: any,
  statusCode: number = 200,
  message?: string
): NextResponse {
  const response: any = {
    success: true,
    data,
    timestamp: new Date().toISOString(),
  }

  if (message) {
    response.message = message
  }

  return NextResponse.json(response, { status: statusCode })
}

// ============================================
// VALIDATION UTILITIES
// ============================================

/**
 * Validate file upload with platform configuration
 */
export async function validateFileUpload(
  fileName: string,
  fileType: string,
  fileSize: number,
  tenantId?: string
): Promise<{ valid: boolean; errors: string[] }> {
  const config = await getApiConfig(tenantId)
  const errors: string[] = []

  if (!fileName || typeof fileName !== 'string') {
    errors.push('File name is required')
  }

  if (!fileType || typeof fileType !== 'string') {
    errors.push('File type is required')
  } else if (!config.allowedFileTypes.includes(fileType.toLowerCase())) {
    errors.push(
      `Invalid file type. Allowed types: ${config.allowedFileTypes.join(', ')}`
    )
  }

  if (!fileSize || typeof fileSize !== 'number') {
    errors.push('File size is required')
  } else {
    if (fileSize > config.maxFileSize) {
      errors.push(
        `File size exceeds maximum limit of ${(config.maxFileSize / 1024 / 1024).toFixed(2)}MB (current: ${(fileSize / 1024 / 1024).toFixed(2)}MB)`
      )
    }
    if (fileSize <= 0) {
      errors.push('File size must be greater than 0')
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Get pagination parameters with platform configuration
 */
export async function getPaginationParams(
  searchParams: URLSearchParams,
  tenantId?: string
): Promise<{ page: number; limit: number; offset: number }> {
  const config = await getApiConfig(tenantId)
  
  const page = Math.max(1, parseInt(searchParams.get('page') || '1'))
  const requestedLimit = parseInt(searchParams.get('limit') || String(config.defaultPageSize))
  const limit = Math.min(requestedLimit, config.maxPageSize)
  const offset = (page - 1) * limit

  return { page, limit, offset }
}

// ============================================
// REQUEST CONTEXT UTILITIES
// ============================================

/**
 * Extract request context for logging
 */
export function getRequestContext(request: Request): {
  ipAddress?: string
  userAgent?: string
} {
  return {
    ipAddress: request.headers.get('x-forwarded-for') || 
               request.headers.get('x-real-ip') || 
               'unknown',
    userAgent: request.headers.get('user-agent') || 'unknown',
  }
}

/**
 * Create comprehensive log context
 */
export function createLogContext(
  request: Request,
  session: any,
  action: string,
  entityType?: string,
  entityId?: string
): LogContext {
  const requestContext = getRequestContext(request)
  
  return {
    tenantId: session?.user?.tenantId,
    userId: session?.user?.id,
    action,
    entityType,
    entityId,
    ...requestContext,
  }
}

// ============================================
// ENVIRONMENT CONFIGURATION
// ============================================

/**
 * Get environment-specific configuration
 */
import { getConfig } from '../config/environment'

export function getEnvironmentConfig() {
  const config = getConfig()
  
  return {
    superAdminApiUrl: config.platform.superAdminApiUrl,
    superAdminApiKey: config.platform.superAdminApiKey,
    razorpayApiKey: config.payment.razorpay.apiKey || '',
    razorpaySecretKey: config.payment.razorpay.secretKey || '',
    isDevelopment: config.isDevelopment,
    isProduction: config.isProduction,
  }
}
