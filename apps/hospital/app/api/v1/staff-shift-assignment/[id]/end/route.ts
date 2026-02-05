/**
 * End Staff Shift Assignment API Route
 * Location: apps/hospital/app/api/v1/staff-shift-assignment/[id]/end/route.ts
 * Requirements: 4.6
 */

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { StaffShiftAssignmentService } from '@/services/shift/staff-shift-assignment.service'
import { endStaffShiftAssignmentSchema } from '@/services/shift/staff-shift-assignment.contract'
import { StaffShiftAssignmentError } from '@/services/shift/staff-shift-assignment.errors'

interface RouteParams {
  params: Promise<{ id: string }>
}

// =============================================================================
// POST - End assignment
// =============================================================================

export async function POST(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession()
    if (!session?.tenantId || !session?.userId) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } },
        { status: 401 }
      )
    }

    const { id } = await params
    const body = await request.json()
    const { effectiveTo } = endStaffShiftAssignmentSchema.parse(body)

    const result = await StaffShiftAssignmentService.endAssignment(
      session.tenantId,
      session.userId,
      id,
      effectiveTo
    )

    return NextResponse.json({ success: true, data: result })
  } catch (error) {
    console.error('POST /api/v1/staff-shift-assignment/[id]/end error:', error)

    if (error instanceof StaffShiftAssignmentError) {
      const status = error.code.includes('NOT_FOUND') ? 404 : 400
      return NextResponse.json(
        { success: false, error: { code: error.code, message: error.message } },
        { status }
      )
    }

    if (error instanceof Error && error.name === 'ZodError') {
      return NextResponse.json(
        { success: false, error: { code: 'VALIDATION_ERROR', message: error.message } },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}
