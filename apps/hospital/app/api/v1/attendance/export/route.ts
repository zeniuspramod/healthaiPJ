/**
 * Attendance Export API Route
 * Location: apps/hospital/app/api/v1/attendance/export/route.ts
 * Requirements: 5.9 - Support attendance export for payroll integration
 * 
 * Security Features:
 * - Rate limiting via @healthai/services
 * - Audit logging for DISHA compliance
 */

import { NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { ZodError } from 'zod'
import { AttendanceExportService } from '@/services/attendance/attendance-export.service'
import { validateAttendanceExportQuery, isAttendanceError } from '@/services/attendance'
import { withRateLimit, HospitalRateLimitPresets } from '@healthai/services'
import {
  AuditLogger,
  AuditResource,
  extractIpAddress,
  extractUserAgent,
} from '@/lib/security'

// ============================================================================
// RESPONSE HELPERS
// ============================================================================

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
// GET /api/v1/attendance/export
// ============================================================================

async function handleGet(req: Request) {
  const auth = await verifyAuth()
  if (auth.error) return auth.error

  try {
    const { searchParams } = new URL(req.url)

    const params = {
      staffMemberId: searchParams.get('staffMemberId') || undefined,
      departmentId: searchParams.get('departmentId') || undefined,
      fromDate: searchParams.get('fromDate') || undefined,
      toDate: searchParams.get('toDate') || undefined,
      format: searchParams.get('format') || 'csv',
    }

    const validatedParams = validateAttendanceExportQuery(params)
    const result = await AttendanceExportService.export(
      auth.session.tenantId,
      auth.session.userId,
      validatedParams
    )

    // Audit log for PHI read (export)
    await AuditLogger.logPhiRead({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.ATTENDANCE,
      endpoint: '/api/v1/attendance/export',
      method: 'GET',
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: `Exported attendance data: ${validatedParams.fromDate} to ${validatedParams.toDate}`,
    })

    // Return file response
    return new NextResponse(result.data, {
      status: 200,
      headers: {
        'Content-Type': result.contentType,
        'Content-Disposition': `attachment; filename="${result.filename}"`,
      },
    })
  } catch (error) {
    return handleError(error)
  }
}

export const GET = withRateLimit(handleGet as (...args: unknown[]) => Promise<Response>, HospitalRateLimitPresets.settings)

// ============================================================================
// ERROR HANDLER
// ============================================================================

function handleError(error: unknown) {
  console.error(
    '[Export API] Error:',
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
