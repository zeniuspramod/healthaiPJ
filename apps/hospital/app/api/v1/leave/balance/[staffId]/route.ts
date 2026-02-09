/**
 * Leave Balance API Route
 * Location: apps/hospital/app/api/v1/leave/balance/[staffId]/route.ts
 * Requirements: 6.6
 */

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { ZodError } from 'zod'
import { LeaveService } from '@/services/leave/leave.service'
import { validateLeaveBalanceQuery, isLeaveError } from '@/services/leave'

// ============================================================================
// TYPES
// ============================================================================

type RouteContext = { params: Promise<{ staffId: string }> }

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
// GET /api/v1/leave/balance/[staffId] - Get leave balance (Requirement 6.6)
// ============================================================================

export async function GET(req: NextRequest, context: RouteContext) {
  const auth = await verifyAuth()
  if (auth.error) return auth.error

  try {
    const { staffId } = await context.params
    const { searchParams } = new URL(req.url)

    const params = validateLeaveBalanceQuery({
      staffMemberId: staffId,
      year: searchParams.get('year') || undefined,
    })

    const result = await LeaveService.getLeaveBalance(auth.session.tenantId, params)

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
    '[Leave Balance API] Error:',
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
