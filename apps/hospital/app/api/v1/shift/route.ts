/**
 * Shift API Routes
 * Location: apps/hospital/app/api/v1/shift/route.ts
 * 
 * GET  - List shifts with pagination and search
 * POST - Create a new shift
 * 
 * Security Features:
 * - Rate limiting via @healthai/services
 * - Audit logging for DISHA compliance
 * - Input sanitization for OWASP compliance
 */

import { NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { ZodError } from 'zod'
import { ShiftService } from '@/services/shift/shift.service'
import { validateQueryShiftParams, validateCreateShiftRequest } from '@/services/shift'
import { isShiftError } from '@/services/shift'
import { withRateLimit, HospitalRateLimitPresets } from '@healthai/services'
import {
  AuditLogger,
  AuditResource,
  extractIpAddress,
  extractUserAgent,
  sanitizeRequestBody,
} from '@/lib/security'

// =============================================================================
// RESPONSE HELPERS
// =============================================================================

function successResponse<T>(data: T, status: number = 200) {
  return NextResponse.json({ success: true, data }, { status })
}

function errorResponse(code: string, message: string, status: number, details?: Record<string, unknown>) {
  return NextResponse.json({
    success: false,
    error: { code, message, details, timestamp: new Date().toISOString() },
  }, { status })
}

// =============================================================================
// AUTH MIDDLEWARE
// =============================================================================

async function verifyAuth() {
  const session = await getServerSession()
  if (!session) return { error: errorResponse('UNAUTHORIZED', 'Authentication required', 401) }
  if (session.portal !== 'hospital') return { error: errorResponse('FORBIDDEN', 'Hospital portal access required', 403) }
  return { session }
}

// =============================================================================
// GET - List Shifts (with rate limiting)
// =============================================================================

async function handleGet(req: Request) {
  const auth = await verifyAuth()
  if (auth.error) return auth.error

  try {
    const { searchParams } = new URL(req.url)
    const params = {
      page: searchParams.get('page') || undefined,
      pageSize: searchParams.get('pageSize') || undefined,
      search: searchParams.get('search') || undefined,
      isActive: searchParams.get('isActive') || undefined,
      sortBy: searchParams.get('sortBy') || undefined,
      sortOrder: searchParams.get('sortOrder') || undefined,
    }
    const validatedParams = validateQueryShiftParams(params)
    const result = await ShiftService.list(auth.session.tenantId, validatedParams)

    // Audit log for PHI read
    await AuditLogger.logPhiRead({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.SHIFT,
      endpoint: '/api/v1/shift',
      method: 'GET',
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: `Listed shifts with ${result.data?.length || 0} results`,
    })

    return successResponse(result)
  } catch (error) {
    return handleError(error)
  }
}

export const GET = withRateLimit(handleGet as (...args: unknown[]) => Promise<Response>, HospitalRateLimitPresets.settings)

// =============================================================================
// POST - Create Shift (with rate limiting)
// =============================================================================

async function handlePost(req: Request) {
  const auth = await verifyAuth()
  if (auth.error) return auth.error

  try {
    // Sanitize and validate request body
    const rawBody = await req.json()
    const sanitizedBody = await sanitizeRequestBody(rawBody, {
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      ipAddress: extractIpAddress(req),
      endpoint: '/api/v1/shift',
    })
    const data = validateCreateShiftRequest(sanitizedBody)
    
    const result = await ShiftService.create(auth.session.tenantId, auth.session.userId, data)

    // Audit log for PHI write
    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.SHIFT,
      resourceId: result.id,
      operation: 'create',
      endpoint: '/api/v1/shift',
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      newValues: { name: data.name },
      description: `Created shift: ${data.name}`,
    })

    return successResponse(result, 201)
  } catch (error) {
    return handleError(error)
  }
}

export const POST = withRateLimit(handlePost as (...args: unknown[]) => Promise<Response>, HospitalRateLimitPresets.settings)

// =============================================================================
// ERROR HANDLER
// =============================================================================

function handleError(error: unknown) {
  console.error('[Shift API] Error:', error instanceof Error ? error.message : 'Unknown error')
  if (error instanceof ZodError) {
    const firstError = error.errors[0]
    return errorResponse('VALIDATION_ERROR', firstError.message, 400, { field: firstError.path.join('.') })
  }
  if (isShiftError(error)) {
    return NextResponse.json(error.toResponse(), { status: error.statusCode })
  }
  if (error instanceof Error) {
    if (error.message.includes('not found')) return errorResponse('NOT_FOUND', 'Resource not found', 404)
    if (error.message.includes('already exists')) return errorResponse('CONFLICT', 'Resource already exists', 409)
  }
  return errorResponse('INTERNAL_ERROR', 'An error occurred', 500)
}
