/**
 * Slot Generation API
 * Admin endpoint to generate slots for doctors
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { slotGenerationService } from '@healthai/services'
import { z } from 'zod'

// Validation schema
const generateSlotsSchema = z.object({
  doctorId: z.string(),
  startDate: z.string().transform((str) => new Date(str)),
  endDate: z.string().transform((str) => new Date(str)),
})

/**
 * POST /api/appointments/slots/generate
 * Generate slots for doctor for date range (admin only)
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user is admin
    const userRole = (session.user as any).role
    if (userRole !== 'admin') {
      return NextResponse.json(
        { error: 'Forbidden: Only admins can generate slots' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const validated = generateSlotsSchema.parse(body)

    const tenantId = (session.user as any).tenantId
    
    console.log('Generating slots:', {
      tenantId,
      doctorId: validated.doctorId,
      startDate: validated.startDate,
      endDate: validated.endDate
    })
    
    const slots = await slotGenerationService.generateSlots(
      tenantId,
      validated.doctorId,
      validated.startDate,
      validated.endDate
    )

    console.log(`Generated ${slots.length} slots`)

    return NextResponse.json({
      success: true,
      slotsGenerated: slots.length,
      count: slots.length,
      message: `Generated ${slots.length} slots successfully`,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error generating slots:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to generate slots' },
      { status: 500 }
    )
  }
}
