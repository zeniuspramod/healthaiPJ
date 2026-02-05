/**
 * Hospital Portal - User Preferences API Route
 * Location: apps/hospital/app/api/v1/user-preferences/route.ts
 * Requirements: 1.6
 * 
 * Security Features:
 * - Rate limiting via @healthai/services
 * - Audit logging for DISHA compliance
 * - Input sanitization for OWASP compliance
 */

import { NextResponse } from 'next/server'
import { ZodError } from 'zod'
import { getCurrentUser } from '@/lib/auth'
import { UserPreferencesService } from '@/services/user-preferences/user-preferences.service'
import { isUserPreferencesError } from '@/services/user-preferences'
import { withRateLimit, HospitalRateLimitPresets } from '@healthai/services'
import {
  AuditLogger,
  AuditResource,
  extractIpAddress,
  extractUserAgent,
  sanitizeRequestBody,
} from '@/lib/security'

// ============================================================================
// RESPONSE HELPERS
// ============================================================================

function successResponse<T>(data: T, status: number = 200) {
  return NextResponse.json({ success: true, data }, { status })
}

function errorResponse(
  code: string,
  message: string,
  status: number,
  details?: Record<string, unknown>
) {
  return NextResponse.json(
    {
      success: false,
      error: { code, message, details, timestamp: new Date().toISOString() },
    },
    { status }
  )
}

function handleZodError(error: ZodError) {
  const firstError = error.errors[0]
  return errorResponse('VALIDATION_ERROR', firstError.message, 400, {
    field: firstError.path.join('.'),
    errors: error.errors,
  })
}

// ============================================================================
// GET /api/v1/user-preferences
// ============================================================================

async function handleGet(req: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return errorResponse('UNAUTHORIZED', 'Authentication required', 401)
    }

    const result = await UserPreferencesService.getByUserId(
      user.tenantId,
      user.id
    )

    // Audit log for PHI read
    await AuditLogger.logPhiRead({
      tenantId: user.tenantId,
      userId: user.id,
      resource: AuditResource.USER_PREFERENCES,
      endpoint: '/api/v1/user-preferences',
      method: 'GET',
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: `Retrieved user preferences`,
    })

    return successResponse(result)
  } catch (error) {
    return handleError(error)
  }
}

export const GET = withRateLimit(handleGet as (...args: unknown[]) => Promise<Response>, HospitalRateLimitPresets.settings)

// ============================================================================
// PUT /api/v1/user-preferences
// ============================================================================

async function handlePut(req: Request) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return errorResponse('UNAUTHORIZED', 'Authentication required', 401)
    }

    // Sanitize and validate request body
    const rawBody = await req.json()
    const sanitizedBody = await sanitizeRequestBody(rawBody, {
      tenantId: user.tenantId,
      userId: user.id,
      ipAddress: extractIpAddress(req),
      endpoint: '/api/v1/user-preferences',
    })

    const result = await UserPreferencesService.update(
      user.tenantId,
      user.id,
      sanitizedBody
    )

    // Audit log for PHI write
    await AuditLogger.logPhiWrite({
      tenantId: user.tenantId,
      userId: user.id,
      resource: AuditResource.USER_PREFERENCES,
      operation: 'update',
      endpoint: '/api/v1/user-preferences',
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      newValues: sanitizedBody,
      description: `Updated user preferences`,
    })

    return successResponse(result)
  } catch (error) {
    return handleError(error)
  }
}

export const PUT = withRateLimit(handlePut as (...args: unknown[]) => Promise<Response>, HospitalRateLimitPresets.settings)

// ============================================================================
// ERROR HANDLER
// ============================================================================

function handleError(error: unknown) {
  console.error('[User Preferences API] Error:', error instanceof Error ? error.message : 'Unknown error')

  if (error instanceof ZodError) {
    return handleZodError(error)
  }

  if (isUserPreferencesError(error)) {
    return NextResponse.json(error.toResponse(), { status: error.statusCode })
  }

  if (error instanceof Error) {
    if (error.message.includes('not found')) {
      return errorResponse('NOT_FOUND', 'Resource not found', 404)
    }
  }

  return errorResponse('INTERNAL_ERROR', 'An error occurred', 500)
}
