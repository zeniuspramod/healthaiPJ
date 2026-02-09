/**
 * Staff Shift Assignment API Routes
 * Location: apps/hospital/app/api/v1/staff-shift-assignment/route.ts
 * Requirements: 4.1, 4.3
 */

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { StaffShiftAssignmentService } from '@/services/shift/staff-shift-assignment.service'
import {
  validateCreateStaffShiftAssignment,
  validateQueryStaffShiftAssignmentParams,
} from '@/services/shift/staff-shift-assignment.contract'
import { StaffShiftAssignmentError } from '@/services/shift/staff-shift-assignment.errors'

// =============================================================================
// GET - List assignments
// =============================================================================

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession()
    if (!session?.tenantId) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const params = validateQueryStaffShiftAssignmentParams({
      page: searchParams.get('page') || undefined,
      pageSize: searchParams.get('pageSize') || undefined,
      staffMemberId: searchParams.get('staffMemberId') || undefined,
      shiftId: searchParams.get('shiftId') || undefined,
      departmentId: searchParams.get('departmentId') || undefined,
      isActive: searchParams.get('isActive') || undefined,
      fromDate: searchParams.get('fromDate') || undefined,
      toDate: searchParams.get('toDate') || undefined,
      sortBy: searchParams.get('sortBy') || undefined,
      sortOrder: searchParams.get('sortOrder') || undefined,
    })

    const result = await StaffShiftAssignmentService.list(
      session.tenantId,
      params
    )

    return NextResponse.json({ success: true, ...result })
  } catch (error) {
    console.error('GET /api/v1/staff-shift-assignment error:', error)

    if (error instanceof StaffShiftAssignmentError) {
      return NextResponse.json(
        { success: false, error: { code: error.code, message: error.message } },
        { status: 400 }
      )
    }

    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}

// =============================================================================
// POST - Create assignment
// =============================================================================

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession()
    if (!session?.tenantId || !session?.userId) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } },
        { status: 401 }
      )
    }

    const body = await request.json()
    const data = validateCreateStaffShiftAssignment(body)

    const result = await StaffShiftAssignmentService.create(
      session.tenantId,
      session.userId,
      data
    )

    return NextResponse.json({ success: true, data: result }, { status: 201 })
  } catch (error) {
    console.error('POST /api/v1/staff-shift-assignment error:', error)

    if (error instanceof StaffShiftAssignmentError) {
      return NextResponse.json(
        { success: false, error: { code: error.code, message: error.message } },
        { status: 400 }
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
