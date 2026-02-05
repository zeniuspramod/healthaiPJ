/**
 * Leave Approval API Route
 * Location: apps/hospital/app/api/v1/leave/[id]/approve/route.ts
 * Requirements: 6.4
 */

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { ZodError } from 'zod'
import { LeaveService } from '@/services/leave/leave.service'
import { validateApproveLeaveRequest, isLeaveError } from '@/services/leave'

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
// POST /api/v1/leave/[id]/approve - Approve or reject leave (Requirement 6.4)
// ============================================================================

export async function POST(req: NextRequest, context: RouteContext) {
  const auth = await verifyAuth()
  if (auth.error) return auth.error

  try {
    const { id } = await context.params
    const body = await req.json()

    const data = validateApproveLeaveRequest({
      leaveId: id,
      status: body.status,
      rejectionReason: body.rejectionReason,
    })

    const result = await LeaveService.approve(
      auth.session.tenantId,
      auth.session.userId,
      data
    )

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
    '[Leave Approval API] Error:',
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
