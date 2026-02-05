/**
 * Bulk Staff Shift Assignment API Route
 * Location: apps/hospital/app/api/v1/staff-shift-assignment/bulk/route.ts
 * Requirements: 4.4
 */

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { StaffShiftAssignmentService } from '@/services/shift/staff-shift-assignment.service'
import { validateBulkStaffShiftAssignment } from '@/services/shift/staff-shift-assignment.contract'
import { StaffShiftAssignmentError } from '@/services/shift/staff-shift-assignment.errors'

// =============================================================================
// POST - Bulk assignment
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
    const data = validateBulkStaffShiftAssignment(body)

    const result = await StaffShiftAssignmentService.bulkAssign(
      session.tenantId,
      session.userId,
      data
    )

    return NextResponse.json({ success: true, data: result }, { status: 201 })
  } catch (error) {
    console.error('POST /api/v1/staff-shift-assignment/bulk error:', error)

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
