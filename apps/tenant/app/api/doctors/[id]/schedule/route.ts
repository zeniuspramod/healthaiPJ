/**
 * Doctor Schedule API
 * Manages doctor schedules and working hours
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { scheduleService } from '@healthai/services'
import { z } from 'zod'

// Validation schema
const scheduleInputSchema = z.object({
  schedules: z.array(
    z.object({
      dayOfWeek: z.number().min(0).max(6),
      startTime: z.string().regex(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/),
      endTime: z.string().regex(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/),
      slotDuration: z.number().min(5).max(120),
      bufferTime: z.number().min(0).max(60).optional(),
      breakStartTime: z.string().regex(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/).optional(),
      breakEndTime: z.string().regex(/^([0-1][0-9]|2[0-3]):[0-5][0-9]$/).optional(),
      isActive: z.boolean().optional(),
    })
  ),
})

/**
 * GET /api/doctors/[id]/schedule
 * Get doctor schedule
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: doctorId } = await params

    const schedules = await scheduleService.getSchedule(doctorId)

    return NextResponse.json({
      success: true,
      schedules,
    })
  } catch (error) {
    console.error('Error fetching doctor schedule:', error)
    return NextResponse.json(
      { error: 'Failed to fetch schedule' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/doctors/[id]/schedule
 * Create or update doctor schedule
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user is admin or the doctor themselves
    const userRole = (session.user as any).role
    const userId = (session.user as any).id
    const { id: doctorId } = await params

    if (userRole !== 'admin' && userId !== doctorId) {
      return NextResponse.json(
        { error: 'Forbidden: Only admins or the doctor can update schedules' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const validated = scheduleInputSchema.parse(body)

    const tenantId = (session.user as any).tenantId
    const schedules = await scheduleService.upsertSchedule(
      tenantId,
      doctorId,
      validated.schedules
    )

    return NextResponse.json({
      success: true,
      schedules,
      message: 'Schedule updated successfully',
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error updating doctor schedule:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to update schedule' },
      { status: 500 }
    )
  }
}
