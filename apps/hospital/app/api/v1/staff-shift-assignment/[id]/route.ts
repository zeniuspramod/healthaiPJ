/**
 * Staff Shift Assignment Detail API Routes
 * Location: apps/hospital/app/api/v1/staff-shift-assignment/[id]/route.ts
 * Requirements: 4.1, 4.6
 */

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { StaffShiftAssignmentService } from '@/services/shift/staff-shift-assignment.service'
import { StaffShiftAssignmentError } from '@/services/shift/staff-shift-assignment.errors'

interface RouteParams {
  params: Promise<{ id: string }>
}

// =============================================================================
// GET - Get assignment by ID
// =============================================================================

export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession()
    if (!session?.tenantId) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } },
        { status: 401 }
      )
    }

    const { id } = await params
    const result = await StaffShiftAssignmentService.getById(
      session.tenantId,
      id
    )

    return NextResponse.json({ success: true, data: result })
  } catch (error) {
    console.error('GET /api/v1/staff-shift-assignment/[id] error:', error)

    if (error instanceof StaffShiftAssignmentError) {
      const status = error.code.includes('NOT_FOUND') ? 404 : 400
      return NextResponse.json(
        { success: false, error: { code: error.code, message: error.message } },
        { status }
      )
    }

    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}

// =============================================================================
// DELETE - Delete assignment
// =============================================================================

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await getServerSession()
    if (!session?.tenantId || !session?.userId) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Unauthorized' } },
        { status: 401 }
      )
    }

    const { id } = await params
    await StaffShiftAssignmentService.delete(
      session.tenantId,
      session.userId,
      id
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('DELETE /api/v1/staff-shift-assignment/[id] error:', error)

    if (error instanceof StaffShiftAssignmentError) {
      const status = error.code.includes('NOT_FOUND') ? 404 : 400
      return NextResponse.json(
        { success: false, error: { code: error.code, message: error.message } },
        { status }
      )
    }

    return NextResponse.json(
      { success: false, error: { code: 'INTERNAL_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}
