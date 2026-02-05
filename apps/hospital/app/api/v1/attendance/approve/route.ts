/**
 * Attendance Approval API Route
 * Location: apps/hospital/app/api/v1/attendance/approve/route.ts
 * Requirements: 5.8 - Attendance approval workflow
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
import { validateApproveAttendanceRequest, isAttendanceError } from '@/services/attendance'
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
// POST /api/v1/attendance/approve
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
      endpoint: '/api/v1/attendance/approve',
    })
    const data = validateApproveAttendanceRequest(sanitizedBody)

    const result = await AttendanceService.approve(
      auth.session.tenantId,
      auth.session.userId,
      data
    )

    // Audit log for PHI write (approval)
    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.ATTENDANCE,
      resourceId: data.attendanceId,
      operation: 'update',
      endpoint: '/api/v1/attendance/approve',
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      newValues: { approved: data.approved, attendanceId: data.attendanceId },
      description: `Approved attendance: ${data.attendanceId}`,
    })

    return successResponse(result)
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
    '[Approval API] Error:',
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
