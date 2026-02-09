/**
 * Attendance Check-In API Route
 * Location: apps/hospital/app/api/v1/attendance/check-in/route.ts
 * Requirements: 5.1 - Record staff check-in times
 * 
 * Security Features:
 * - Rate limiting via @healthai/services
 * - Audit logging for DISHA compliance
 * - Input sanitization for OWASP compliance
 */

import { NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { ZodError } from 'zod'
import { AttendanceService } from '@/services/attendance/attendance.service'
import { validateCheckInRequest, isAttendanceError } from '@/services/attendance'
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
// POST /api/v1/attendance/check-in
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
      endpoint: '/api/v1/attendance/check-in',
    })
    const data = validateCheckInRequest(sanitizedBody)

    const result = await AttendanceService.checkIn(
      auth.session.tenantId,
      auth.session.userId,
      data
    )

    // Audit log for PHI write (check-in)
    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.ATTENDANCE,
      resourceId: result.id,
      operation: 'create',
      endpoint: '/api/v1/attendance/check-in',
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      newValues: { staffMemberId: data.staffMemberId, checkInTime: data.checkInTime },
      description: `Staff check-in: ${data.staffMemberId}`,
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
    '[Check-In API] Error:',
    error instanceof Error ? error.message : 'Unknown error'
  )

  if (error instanceof ZodError) {
    return errorResponse('VALIDATION_ERROR', error.errors[0].message, 400)
  }

  if (isAttendanceError(error)) {
    return NextResponse.json(error.toResponse(), { status: error.statusCode })
  }

  return errorResponse('INTERNAL_ERROR', 'An error occurred', 500)
}
