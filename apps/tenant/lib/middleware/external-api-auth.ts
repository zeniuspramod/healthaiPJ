import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'crypto'
import { getConfig } from '../config/environment'

/**
 * External API Authentication Middleware
 * 
 * This middleware handles authentication for external API endpoints
 * that are called by the Super Admin Portal to retrieve metrics and analytics.
 */

export interface ExternalApiContext {
  request: NextRequest
  authenticatedCaller: 'super-admin' | 'patient-portal'
}

export type ExternalApiHandler = (
  request: NextRequest,
  context: ExternalApiContext
) => Promise<Response>

/**
 * Standard error response format for external APIs
 */
interface ApiErrorResponse {
  error: {
    code: string
    message: string
    details?: any
    timestamp: string
    requestId: string
  }
}

/**
 * Create a standardized error response
 */
function createErrorResponse(
  code: string,
  message: string,
  status: number,
  details?: any
): NextResponse {
  const requestId = generateRequestId()
  
  const errorResponse: ApiErrorResponse = {
    error: {
      code,
      message,
      details,
      timestamp: new Date().toISOString(),
      requestId,
    }
  }

  return NextResponse.json(errorResponse, { status })
}

/**
 * Generate a unique request ID for tracing
 */
function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
}

/**
 * Hash an API key for comparison (SHA-256)
 */
function hashApiKey(apiKey: string): string {
  return createHash('sha256').update(apiKey).digest('hex')
}

/**
 * Validate API key authentication
 */
function validateApiKey(providedKey: string | null): 'super-admin' | 'patient-portal' | null {
  if (!providedKey) {
    return null
  }

  // Get expected API keys from environment
  const config = getConfig()
  const superAdminApiKey = config.platform.superAdminApiKey
  const patientPortalApiKey = process.env.PATIENT_PORTAL_API_KEY

  if (!superAdminApiKey) {
    console.error('SUPER_ADMIN_API_KEY not configured in environment')
    return null
  }

  // Hash the provided key for comparison
  const hashedProvidedKey = hashApiKey(providedKey)
  
  // Compare with super admin key
  if (superAdminApiKey && hashedProvidedKey === hashApiKey(superAdminApiKey)) {
    return 'super-admin'
  }

  // Compare with patient portal key (if configured)
  if (patientPortalApiKey && hashedProvidedKey === hashApiKey(patientPortalApiKey)) {
    return 'patient-portal'
  }

  return null
}

/**
 * Extract API key from request headers
 */
function extractApiKey(request: NextRequest): string | null {
  // Try Authorization header first (Bearer token)
  const authHeader = request.headers.get('authorization')
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.substring(7)
  }

  // Try X-API-Key header
  const apiKeyHeader = request.headers.get('x-api-key')
  if (apiKeyHeader) {
    return apiKeyHeader
  }

  return null
}

/**
 * Log API request for monitoring and audit
 */
function logApiRequest(
  request: NextRequest,
  authenticatedCaller: string,
  status: number,
  startTime: number
) {
  const duration = Date.now() - startTime
  const endpoint = new URL(request.url).pathname
  
  console.log('External API Request', {
    endpoint,
    method: request.method,
    caller: authenticatedCaller,
    status,
    duration: `${duration}ms`,
    timestamp: new Date().toISOString(),
    userAgent: request.headers.get('user-agent'),
    ip: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip'),
  })
}

/**
 * Protect an external API route with authentication
 * 
 * Usage:
 * export const GET = protectExternalApiRoute(async (request, { authenticatedCaller }) => {
 *   // Your API logic here
 *   // authenticatedCaller is guaranteed to be valid ('super-admin' or 'patient-portal')
 * })
 */
export function protectExternalApiRoute(handler: ExternalApiHandler) {
  return async (request: NextRequest, routeContext?: any) => {
    const startTime = Date.now()
    
    try {
      // Extract API key from request
      const apiKey = extractApiKey(request)
      
      if (!apiKey) {
        logApiRequest(request, 'unauthenticated', 401, startTime)
        return createErrorResponse(
          'UNAUTHORIZED',
          'Missing API key. Provide API key in Authorization header (Bearer token) or X-API-Key header.',
          401
        )
      }

      // Validate API key
      const authenticatedCaller = validateApiKey(apiKey)
      
      if (!authenticatedCaller) {
        logApiRequest(request, 'invalid-key', 401, startTime)
        return createErrorResponse(
          'UNAUTHORIZED',
          'Invalid API key.',
          401
        )
      }

      // Call the protected handler
      const response = await handler(request, {
        request,
        authenticatedCaller,
      })

      // Log successful request
      logApiRequest(request, authenticatedCaller, response.status, startTime)
      
      return response

    } catch (error) {
      console.error('External API route error:', error)
      logApiRequest(request, 'error', 500, startTime)
      
      return createErrorResponse(
        'INTERNAL_ERROR',
        'Internal server error',
        500,
        process.env.NODE_ENV === 'development' ? error : undefined
      )
    }
  }
}

/**
 * Require specific caller type for an endpoint
 */
export function requireCaller(allowedCallers: Array<'super-admin' | 'patient-portal'>) {
  return function (handler: ExternalApiHandler): ExternalApiHandler {
    return async (request: NextRequest, context: ExternalApiContext) => {
      if (!allowedCallers.includes(context.authenticatedCaller)) {
        return createErrorResponse(
          'FORBIDDEN',
          `Access denied. This endpoint is only available to: ${allowedCallers.join(', ')}`,
          403
        )
      }
      
      return handler(request, context)
    }
  }
}

/**
 * Rate limiting for external API endpoints
 * Simple in-memory rate limiter (for production, use Redis)
 */
const rateLimitStore = new Map<string, { count: number; resetTime: number }>()

export function rateLimit(requestsPerHour: number = 1000) {
  return function (handler: ExternalApiHandler): ExternalApiHandler {
    return async (request: NextRequest, context: ExternalApiContext) => {
      const key = `${context.authenticatedCaller}_${request.headers.get('x-forwarded-for') || 'unknown'}`
      const now = Date.now()
      const windowMs = 60 * 60 * 1000 // 1 hour
      
      const current = rateLimitStore.get(key)
      
      if (!current || now > current.resetTime) {
        // Reset or initialize
        rateLimitStore.set(key, { count: 1, resetTime: now + windowMs })
      } else {
        // Increment count
        current.count++
        
        if (current.count > requestsPerHour) {
          return createErrorResponse(
            'RATE_LIMIT_EXCEEDED',
            `Rate limit exceeded. Maximum ${requestsPerHour} requests per hour.`,
            429,
            {
              limit: requestsPerHour,
              remaining: 0,
              resetTime: new Date(current.resetTime).toISOString(),
            }
          )
        }
      }
      
      return handler(request, context)
    }
  }
}

/**
 * Combine multiple middleware functions for external APIs
 */
export function combineExternalMiddleware(...middlewares: Array<(handler: ExternalApiHandler) => ExternalApiHandler>) {
  return function (handler: ExternalApiHandler): ExternalApiHandler {
    return middlewares.reduceRight((acc, middleware) => middleware(acc), handler)
  }
}

/**
 * Example usage patterns:
 * 
 * // Basic protection (any authenticated caller)
 * export const GET = protectExternalApiRoute(async (request, { authenticatedCaller }) => {
 *   // Your logic here
 * })
 * 
 * // Super admin only
 * export const GET = protectExternalApiRoute(
 *   requireCaller(['super-admin'])(async (request, { authenticatedCaller }) => {
 *     // Only super admin can access
 *   })
 * )
 * 
 * // With rate limiting
 * export const GET = protectExternalApiRoute(
 *   combineExternalMiddleware(
 *     requireCaller(['super-admin']),
 *     rateLimit(500) // 500 requests per hour
 *   )(async (request, { authenticatedCaller }) => {
 *     // Your logic here
 *   })
 * )
 */
