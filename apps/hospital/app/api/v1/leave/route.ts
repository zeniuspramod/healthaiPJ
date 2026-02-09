/**
 * Leave API Routes
 * Location: apps/hospital/app/api/v1/leave/route.ts
 * Requirements: 6.1, 6.6, 6.10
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
import {
  validateQueryLeaveParams,
  isLeaveError,
} from '@/services/leave'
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

function successResponse<T>(data: T, status = 200) {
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
// GET /api/v1/leave - List leave requests
// ============================================================================

async function handleGet(req: Request) {
  const auth = await verifyAuth()
  if (auth.error) return auth.error

  try {
    const { searchParams } = new URL(req.url)

    const params = {
      page: searchParams.get('page') || undefined,
      pageSize: searchParams.get('pageSize') || undefined,
      staffMemberId: searchParams.get('staffMemberId') || undefined,
      departmentId: searchParams.get('departmentId') || undefined,
      leaveType: searchParams.get('leaveType') || undefined,
      status: searchParams.get('status') || undefined,
      fromDate: searchParams.get('fromDate') || undefined,
      toDate: searchParams.get('toDate') || undefined,
      sortBy: searchParams.get('sortBy') || undefined,
      sortOrder: searchParams.get('sortOrder') || undefined,
    }

    const validatedParams = validateQueryLeaveParams(params)
    const result = await LeaveService.list(auth.session.tenantId, validatedParams)

    // Audit log for PHI read
    await AuditLogger.logPhiRead({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.LEAVE,
      endpoint: '/api/v1/leave',
      method: 'GET',
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: `Listed leave requests with ${result.data?.length || 0} results`,
    })

    return successResponse(result)
  } catch (error) {
    return handleError(error)
  }
}

export const GET = withRateLimit(handleGet as (...args: unknown[]) => Promise<Response>, HospitalRateLimitPresets.settings)

// ============================================================================
// POST /api/v1/leave - Apply for leave (Requirement 6.1)
// ============================================================================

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
      endpoint: '/api/v1/leave',
    })

    const result = await LeaveService.apply(
      auth.session.tenantId,
      auth.session.userId,
      sanitizedBody
    )

    // Audit log for PHI write
    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.LEAVE,
      resourceId: result.id,
      operation: 'create',
      endpoint: '/api/v1/leave',
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      newValues: { staffMemberId: sanitizedBody.staffMemberId, leaveType: sanitizedBody.leaveType },
      description: `Applied for leave: ${result.id}`,
    })

    return successResponse(result, 201)
  } catch (error) {
    return handleError(error)
  }
}

export const POST = withRateLimit(handlePost as (...args: unknown[]) => Promise<Response>, HospitalRateLimitPresets.settings)

// ============================================================================
// ERROR HANDLER
// ============================================================================

function handleError(error: unknown) {
  console.error(
    '[Leave API] Error:',
    error instanceof Error ? error.message : 'Unknown error'
  )

  if (error instanceof ZodError) {
    const firstError = error.errors[0]
    return errorResponse('VALIDATION_ERROR', firstError.message, 400, {
      field: firstError.path.join('.'),
    })
  }

  if (isLeaveError(error)) {
    return NextResponse.json(error.toResponse(), { status: error.statusCode })
  }

  if (error instanceof Error) {
    if (error.message.includes('not found')) {
      return errorResponse('NOT_FOUND', 'Resource not found', 404)
    }
    if (error.message.includes('already exists')) {
      return errorResponse('CONFLICT', 'Resource already exists', 409)
    }
  }

  return errorResponse('INTERNAL_ERROR', 'An error occurred', 500)
}
