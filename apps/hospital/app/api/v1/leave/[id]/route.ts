/**
 * Leave API Routes (by ID)
 * Location: apps/hospital/app/api/v1/leave/[id]/route.ts
 * Requirements: 6.1, 6.9
 * 
 * Security Features:
 * - Rate limiting via @healthai/services
 * - Audit logging for DISHA compliance
 * - Input sanitization for OWASP compliance
 */

import { NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { ZodError } from 'zod'
import { LeaveService } from '@/services/leave/leave.service'
import { isLeaveError } from '@/services/leave'
import { withRateLimit, HospitalRateLimitPresets } from '@healthai/services'
import {
  AuditLogger,
  AuditResource,
  extractIpAddress,
  extractUserAgent,
  sanitizeRequestBody,
} from '@/lib/security'

// ============================================================================
// TYPES
// ============================================================================

type RouteContext = { params: Promise<{ id: string }> }

// ============================================================================
// RESPONSE HELPERS
// ============================================================================

function successResponse<T>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status })
}

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json(
    {
      success: false,
      error: { code, message, timestamp: new Date().toISOString() },
    },
    { status }
  )
}

// ============================================================================
// AUTH MIDDLEWARE
// ============================================================================

async function verifyAuth() {
  const session = await getServerSession()
  if (!session) {
    return { error: errorResponse('UNAUTHORIZED', 'Authentication required', 401) }
  }
  if (session.portal !== 'hospital') {
    return { error: errorResponse('FORBIDDEN', 'Hospital portal access required', 403) }
  }
  return { session }
}

// ============================================================================
// GET /api/v1/leave/[id]
// ============================================================================

async function handleGet(req: Request, context: RouteContext) {
  const auth = await verifyAuth()
  if (auth.error) return auth.error

  try {
    const { id } = await context.params
    const result = await LeaveService.getById(auth.session.tenantId, id)

    // Audit log for PHI read
    await AuditLogger.logPhiRead({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.LEAVE,
      resourceId: id,
      endpoint: `/api/v1/leave/${id}`,
      method: 'GET',
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: `Retrieved leave request: ${id}`,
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

// ============================================================================
// PUT /api/v1/leave/[id]
// ============================================================================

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
      endpoint: `/api/v1/leave/${id}`,
    })

    const result = await LeaveService.update(
      auth.session.tenantId,
      auth.session.userId,
      id,
      sanitizedBody
    )

    // Audit log for PHI write
    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.LEAVE,
      resourceId: id,
      operation: 'update',
      endpoint: `/api/v1/leave/${id}`,
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      newValues: sanitizedBody,
      description: `Updated leave request: ${id}`,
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

// ============================================================================
// DELETE /api/v1/leave/[id]
// ============================================================================

async function handleDelete(req: Request, context: RouteContext) {
  const auth = await verifyAuth()
  if (auth.error) return auth.error

  try {
    const { id } = await context.params
    await LeaveService.delete(
      auth.session.tenantId,
      auth.session.userId,
      id
    )

    // Audit log for PHI write
    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.LEAVE,
      resourceId: id,
      operation: 'delete',
      endpoint: `/api/v1/leave/${id}`,
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: `Deleted leave request: ${id}`,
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

// ============================================================================
// ERROR HANDLER
// ============================================================================

function handleError(error: unknown) {
  console.error(
    '[Leave API] Error:',
    error instanceof Error ? error.message : 'Unknown error'
  )

  if (error instanceof ZodError) {
    return errorResponse('VALIDATION_ERROR', error.errors[0].message, 400)
  }

  if (isLeaveError(error)) {
    return NextResponse.json(error.toResponse(), { status: error.statusCode })
  }

  if (error instanceof Error && error.message.includes('not found')) {
    return errorResponse('NOT_FOUND', 'Resource not found', 404)
  }

  return errorResponse('INTERNAL_ERROR', 'An error occurred', 500)
}
