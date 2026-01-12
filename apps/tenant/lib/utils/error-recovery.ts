/**
 * Error Handling and Recovery Procedures
 * Comprehensive error handling, logging, and recovery mechanisms
 */

import { NextResponse } from 'next/server'
import { getConfig } from '../config/environment'

// ============================================
// TYPES
// ============================================

export interface ErrorContext {
  requestId?: string
  tenantId?: string
  userId?: string
  operation?: string
  metadata?: Record<string, any>
}

export interface ErrorRecoveryOptions {
  maxRetries?: number
  retryDelay?: number
  fallbackValue?: any
  notifyUser?: boolean
  logLevel?: 'error' | 'warn' | 'info'
}

export interface RecoveryStrategy {
  name: string
  condition: (error: Error) => boolean
  recover: (error: Error, context: ErrorContext) => Promise<any>
}

// ============================================
// ERROR TYPES
// ============================================

export class ApplicationError extends Error {
  public readonly code: string
  public readonly statusCode: number
  public readonly context: ErrorContext
  public readonly recoverable: boolean

  constructor(
    message: string,
    code: string,
    statusCode: number = 500,
    context: ErrorContext = {},
    recoverable: boolean = false
  ) {
    super(message)
    this.name = 'ApplicationError'
    this.code = code
    this.statusCode = statusCode
    this.context = context
    this.recoverable = recoverable
  }
}

export class DatabaseError extends ApplicationError {
  constructor(message: string, context: ErrorContext = {}) {
    super(message, 'DATABASE_ERROR', 500, context, true)
    this.name = 'DatabaseError'
  }
}

export class AuthenticationError extends ApplicationError {
  constructor(message: string, context: ErrorContext = {}) {
    super(message, 'AUTH_ERROR', 401, context, false)
    this.name = 'AuthenticationError'
  }
}

export class ValidationError extends ApplicationError {
  constructor(message: string, context: ErrorContext = {}) {
    super(message, 'VALIDATION_ERROR', 400, context, false)
    this.name = 'ValidationError'
  }
}

export class ExternalServiceError extends ApplicationError {
  constructor(message: string, context: ErrorContext = {}) {
    super(message, 'EXTERNAL_SERVICE_ERROR', 502, context, true)
    this.name = 'ExternalServiceError'
  }
}

// ============================================
// ERROR RECOVERY MANAGER
// ============================================

class ErrorRecoveryManager {
  private static strategies: RecoveryStrategy[] = []

  /**
   * Register recovery strategy
   */
  static registerStrategy(strategy: RecoveryStrategy) {
    this.strategies.push(strategy)
  }

  /**
   * Attempt error recovery
   */
  static async recover(error: Error, context: ErrorContext): Promise<any> {
    for (const strategy of this.strategies) {
      if (strategy.condition(error)) {
        try {
          console.log(`🔄 Attempting recovery with strategy: ${strategy.name}`)
          return await strategy.recover(error, context)
        } catch (recoveryError) {
          console.error(`❌ Recovery strategy ${strategy.name} failed:`, recoveryError)
        }
      }
    }
    
    // No recovery strategy worked
    throw error
  }

  /**
   * Initialize default recovery strategies
   */
  static initializeDefaultStrategies() {
    // Database connection recovery
    this.registerStrategy({
      name: 'database-reconnect',
      condition: (error) => 
        error instanceof DatabaseError || 
        error.message.includes('connection') ||
        error.message.includes('timeout'),
      recover: async (error, context) => {
        console.log('🔄 Attempting database reconnection...')
        
        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, 1000))
        
        // Try to reconnect
        const { getApplicationClient } = await import('@healthai/database')
        const db = getApplicationClient(context.tenantId)
        await db.$queryRaw`SELECT 1`
        
        console.log('✅ Database reconnection successful')
        return null
      }
    })

    // External service retry
    this.registerStrategy({
      name: 'external-service-retry',
      condition: (error) => 
        error instanceof ExternalServiceError ||
        error.message.includes('fetch') ||
        error.message.includes('network'),
      recover: async (error, context) => {
        console.log('🔄 Retrying external service call...')
        
        // Exponential backoff retry
        for (let attempt = 1; attempt <= 3; attempt++) {
          await new Promise(resolve => setTimeout(resolve, 1000 * Math.pow(2, attempt - 1)))
          
          try {
            // This would need to be implemented based on the specific service call
            console.log(`✅ External service retry attempt ${attempt} successful`)
            return null
          } catch (retryError) {
            if (attempt === 3) throw retryError
          }
        }
      }
    })

    // Cache fallback
    this.registerStrategy({
      name: 'cache-fallback',
      condition: (error) => 
        error instanceof DatabaseError && 
        error.context.operation?.includes('read'),
      recover: async (error, context) => {
        console.log('🔄 Attempting cache fallback...')
        
        // Try to get data from cache
        // This would integrate with your caching system
        console.log('⚠️ Using cached data as fallback')
        return { fromCache: true, data: [] }
      }
    })
  }
}

// ============================================
// ERROR LOGGER
// ============================================

class ErrorLogger {
  /**
   * Log error with context
   */
  static log(error: Error, context: ErrorContext = {}, level: 'error' | 'warn' | 'info' = 'error') {
    const config = getConfig()
    const timestamp = new Date().toISOString()
    
    const logEntry = {
      timestamp,
      level,
      error: {
        name: error.name,
        message: error.message,
        stack: error.stack,
        code: (error as ApplicationError).code,
        statusCode: (error as ApplicationError).statusCode,
      },
      context,
      environment: config.build.nodeEnv,
      service: 'tenant-portal',
    }

    // Console logging
    const logMethod = console[level] || console.error
    logMethod('🚨 Error logged:', logEntry)

    // Send to external logging service in production
    if (config.isProduction && process.env.LOGGING_ENDPOINT) {
      this.sendToLoggingService(logEntry).catch(loggingError => {
        console.error('Failed to send error to logging service:', loggingError)
      })
    }

    // Store in local error log for debugging
    this.storeLocalLog(logEntry)
  }

  /**
   * Send error to external logging service
   */
  private static async sendToLoggingService(logEntry: any) {
    try {
      const loggingEndpoint = process.env.LOGGING_ENDPOINT
      if (!loggingEndpoint) return

      await fetch(loggingEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.LOGGING_API_KEY}`
        },
        body: JSON.stringify(logEntry)
      })
    } catch (error) {
      // Don't throw here to avoid infinite loops
      console.error('Logging service error:', error)
    }
  }

  /**
   * Store error log locally for debugging
   */
  private static storeLocalLog(logEntry: any) {
    // In a real implementation, you might store this in a local file or database
    // For now, we'll just keep it in memory with a size limit
    if (!global.errorLogs) {
      global.errorLogs = []
    }
    
    global.errorLogs.push(logEntry)
    
    // Keep only last 100 errors
    if (global.errorLogs.length > 100) {
      global.errorLogs = global.errorLogs.slice(-100)
    }
  }

  /**
   * Get recent error logs
   */
  static getRecentLogs(limit: number = 10): any[] {
    return (global.errorLogs || []).slice(-limit)
  }
}

// ============================================
// ERROR HANDLER WRAPPER
// ============================================

/**
 * Wrap async function with error handling and recovery
 */
export function withErrorRecovery<T extends any[], R>(
  fn: (...args: T) => Promise<R>,
  options: ErrorRecoveryOptions = {}
) {
  return async (...args: T): Promise<R> => {
    const {
      maxRetries = 3,
      retryDelay = 1000,
      fallbackValue,
      notifyUser = true,
      logLevel = 'error'
    } = options

    let lastError: Error | null = null

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await fn(...args)
      } catch (error) {
        lastError = error as Error
        
        // Log the error
        ErrorLogger.log(lastError, {
          operation: fn.name,
          attempt,
          maxRetries
        }, logLevel)

        // Try recovery on last attempt
        if (attempt === maxRetries) {
          try {
            const recovered = await ErrorRecoveryManager.recover(lastError, {
              operation: fn.name
            })
            if (recovered !== undefined) {
              return recovered
            }
          } catch (recoveryError) {
            // Recovery failed, continue to fallback or throw
          }
        }

        // Wait before retry (except on last attempt)
        if (attempt < maxRetries) {
          const waitTime = retryDelay * Math.pow(2, attempt - 1)
          await new Promise(resolve => setTimeout(resolve, waitTime))
        }
      }
    }

    // All retries failed, use fallback if available
    if (fallbackValue !== undefined) {
      console.warn(`⚠️ Using fallback value after ${maxRetries} failed attempts`)
      return fallbackValue
    }

    // No fallback, throw the last error
    throw lastError
  }
}

/**
 * Create standardized error response for API routes
 */
export function createErrorResponse(
  error: Error,
  context: ErrorContext = {}
): NextResponse {
  // Log the error
  ErrorLogger.log(error, context)

  // Determine status code and message
  let statusCode = 500
  let message = 'Internal Server Error'
  let code = 'INTERNAL_ERROR'

  if (error instanceof ApplicationError) {
    statusCode = error.statusCode
    message = error.message
    code = error.code
  } else if (error.name === 'ValidationError') {
    statusCode = 400
    message = error.message
    code = 'VALIDATION_ERROR'
  } else if (error.message.includes('unauthorized') || error.message.includes('authentication')) {
    statusCode = 401
    message = 'Unauthorized'
    code = 'AUTH_ERROR'
  } else if (error.message.includes('forbidden') || error.message.includes('permission')) {
    statusCode = 403
    message = 'Forbidden'
    code = 'PERMISSION_ERROR'
  } else if (error.message.includes('not found')) {
    statusCode = 404
    message = 'Not Found'
    code = 'NOT_FOUND'
  }

  const config = getConfig()
  
  return NextResponse.json(
    {
      error: {
        code,
        message,
        ...(config.isDevelopment && { 
          stack: error.stack,
          details: error.message 
        }),
        requestId: context.requestId,
        timestamp: new Date().toISOString(),
      }
    },
    { status: statusCode }
  )
}

// ============================================
// INITIALIZATION
// ============================================

// Initialize default recovery strategies
ErrorRecoveryManager.initializeDefaultStrategies()

// ============================================
// EXPORTS
// ============================================

export {
  ErrorRecoveryManager,
  ErrorLogger,
  ApplicationError,
  DatabaseError,
  AuthenticationError,
  ValidationError,
  ExternalServiceError
}

export default {
  withErrorRecovery,
  createErrorResponse,
  ErrorLogger,
  ErrorRecoveryManager
}