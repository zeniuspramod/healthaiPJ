/**
 * Shift API Routes (by ID)
 * Location: apps/hospital/app/api/v1/shift/[id]/route.ts
 * 
 * GET    - Get shift by ID
 * PUT    - Update shift
 * DELETE - Soft delete shift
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
import { validateUpdateShiftRequest } from '@/services/shift'
import { isShiftError } from '@/services/shift'
import { withRateLimit, HospitalRateLimitPresets } from '@healthai/services'
import {
  AuditLogger,
  AuditResource,
  extractIpAddress,
  extractUserAgent,
  sanitizeRequestBody,
} from '@/lib/security'

type RouteContext = { params: Promise<{ id: string }> }

// =============================================================================
// RESPONSE HELPERS
// =============================================================================

function successResponse<T>(data: T, status: number = 200) {
  return NextResponse.json({ success: true, data }, { status })
}

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json({ success: false, error: { code, message, timestamp: new Date().toISOString() } }, { status })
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
// GET - Get Shift by ID (with rate limiting)
// =============================================================================

async function handleGet(req: Request, context: RouteContext) {
  const auth = await verifyAuth()
  if (auth.error) return auth.error
  
  try {
    const { id } = await context.params
    const result = await ShiftService.getById(auth.session.tenantId, id)

    // Audit log for PHI read
    await AuditLogger.logPhiRead({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.SHIFT,
      resourceId: id,
      endpoint: `/api/v1/shift/${id}`,
      method: 'GET',
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: `Retrieved shift: ${result.name}`,
    })

    return successResponse(result)
  } catch (error) {
    return handleError(error)
  }
}

export const GET = withRateLimit(
  ((req: Request, ctx: RouteContext) => handleGet(req, ctx)) as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.settings
)

// =============================================================================
// PUT - Update Shift (with rate limiting)
// =============================================================================

async function handlePut(req: Request, context: RouteContext) {
  const auth = await verifyAuth()
  if (auth.error) return auth.error
  
  try {
    const { id } = await context.params
    
    // Sanitize and validate request body
    const rawBody = await req.json()
    const sanitizedBody = await sanitizeRequestBody(rawBody, {
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      ipAddress: extractIpAddress(req),
      endpoint: `/api/v1/shift/${id}`,
    })
    const data = validateUpdateShiftRequest(sanitizedBody)
    
    const result = await ShiftService.update(auth.session.tenantId, auth.session.userId, id, data)

    // Audit log for PHI write
    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.SHIFT,
      resourceId: id,
      operation: 'update',
      endpoint: `/api/v1/shift/${id}`,
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      newValues: data,
      description: `Updated shift: ${result.name}`,
    })

    return successResponse(result)
  } catch (error) {
    return handleError(error)
  }
}

export const PUT = withRateLimit(
  ((req: Request, ctx: RouteContext) => handlePut(req, ctx)) as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.settings
)

// =============================================================================
// DELETE - Soft Delete Shift (with rate limiting)
// =============================================================================

async function handleDelete(req: Request, context: RouteContext) {
  const auth = await verifyAuth()
  if (auth.error) return auth.error
  
  try {
    const { id } = await context.params
    await ShiftService.delete(auth.session.tenantId, auth.session.userId, id)

    // Audit log for PHI write
    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.SHIFT,
      resourceId: id,
      operation: 'delete',
      endpoint: `/api/v1/shift/${id}`,
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: `Deleted shift: ${id}`,
    })

    return successResponse({ deleted: true })
  } catch (error) {
    return handleError(error)
  }
}

export const DELETE = withRateLimit(
  ((req: Request, ctx: RouteContext) => handleDelete(req, ctx)) as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.settings
)

// =============================================================================
// ERROR HANDLER
// =============================================================================

function handleError(error: unknown) {
  console.error('[Shift API] Error:', error instanceof Error ? error.message : 'Unknown error')
  if (error instanceof ZodError) return errorResponse('VALIDATION_ERROR', error.errors[0].message, 400)
  if (isShiftError(error)) return NextResponse.json(error.toResponse(), { status: error.statusCode })
  if (error instanceof Error && error.message.includes('not found')) return errorResponse('NOT_FOUND', 'Resource not found', 404)
  return errorResponse('INTERNAL_ERROR', 'An error occurred', 500)
}
