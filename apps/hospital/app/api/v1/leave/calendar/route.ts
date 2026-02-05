/**
 * Leave Calendar API Route
 * Location: apps/hospital/app/api/v1/leave/calendar/route.ts
 * Requirements: 6.10
 */

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { ZodError } from 'zod'
import { LeaveService } from '@/services/leave/leave.service'
import { validateLeaveCalendarQuery, isLeaveError } from '@/services/leave'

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
// GET /api/v1/leave/calendar - Get leave calendar (Requirement 6.10)
// ============================================================================

export async function GET(req: NextRequest) {
  const auth = await verifyAuth()
  if (auth.error) return auth.error

  try {
    const { searchParams } = new URL(req.url)

    const params = validateLeaveCalendarQuery({
      departmentId: searchParams.get('departmentId') || undefined,
      month: searchParams.get('month'),
      year: searchParams.get('year'),
    })

    const result = await LeaveService.getLeaveCalendar(auth.session.tenantId, params)

    return successResponse(result)
  } catch (error) {
    return handleError(error)
  }
}

// ============================================================================
// ERROR HANDLER
// ============================================================================

function handleError(error: unknown) {
  console.error(
    '[Leave Calendar API] Error:',
    error instanceof Error ? error.message : 'Unknown error'
  )

  if (error instanceof ZodError) {
    return errorResponse('VALIDATION_ERROR', error.errors[0].message, 400)
  }

  if (isLeaveError(error)) {
    return NextResponse.json(error.toResponse(), { status: error.statusCode })
  }

  return errorResponse('INTERNAL_ERROR', 'An error occurred', 500)
}
