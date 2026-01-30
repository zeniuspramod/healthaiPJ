/**
 * Appointment Slots API
 * Manages appointment slot availability
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { slotGenerationService } from '@healthai/services'

/**
 * GET /api/appointments/slots
 * Get available slots for doctor on date
 */
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const doctorId = searchParams.get('doctorId')
    const date = searchParams.get('date')
    const duration = searchParams.get('duration')
    const includeAll = searchParams.get('includeAll') === 'true' // For management view

    if (!doctorId || !date) {
      return NextResponse.json(
        { error: 'doctorId and date are required' },
        { status: 400 }
      )
    }

    let slots
    
    if (includeAll) {
      // For management view - return ALL slots including blocked
      const prisma = await import('@/lib/db').then(m => m.db)
      slots = await prisma.appointmentSlot.findMany({
        where: {
          doctorId,
          date: new Date(date)
        },
        orderBy: {
          startTime: 'asc'
        }
      })
    } else {
      // For booking view - only available slots
      slots = await slotGenerationService.getAvailableSlots(
        doctorId,
        new Date(date),
        duration ? parseInt(duration) : undefined
      )
    }

    return NextResponse.json({
      success: true,
      date,
      doctorId,
      slots,
      count: slots.length,
    })
  } catch (error) {
    console.error('Error fetching slots:', error)
    return NextResponse.json(
      { error: 'Failed to fetch slots' },
      { status: 500 }
    )
  }
}
