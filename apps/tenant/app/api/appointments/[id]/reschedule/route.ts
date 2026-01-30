/**
 * Appointment Reschedule API
 * Reschedules appointments to new slots
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { bookingService } from '@healthai/services'
import { z } from 'zod'

// Validation schema
const rescheduleSchema = z.object({
  newSlotId: z.string(),
  reason: z.string().optional(),
  adjustPayment: z.boolean().optional(),
})

/**
 * POST /api/appointments/[id]/reschedule
 * Reschedule appointment to new slot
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

    const { id: appointmentId } = await params
    const body = await request.json()
    const validated = rescheduleSchema.parse(body)

    const appointment = await bookingService.rescheduleAppointment(
      appointmentId,
      validated.newSlotId,
      validated.reason
    )

    return NextResponse.json({
      success: true,
      appointment,
      message: 'Appointment rescheduled successfully',
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error rescheduling appointment:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to reschedule appointment' },
      { status: 500 }
    )
  }
}
