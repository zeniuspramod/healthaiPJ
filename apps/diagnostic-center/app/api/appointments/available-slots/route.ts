import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { UnifiedAppointmentService, withRateLimit, RateLimitPresets } from '@healthai/services'
import { z } from 'zod'

// Validation schema
const availableSlotsSchema = z.object({
    testId: z.string().min(1),
    testType: z.enum(['lab', 'imaging']),
    date: z.string().transform(str => new Date(str)),
})

/**
 * GET /api/appointments/available-slots
 * Get available appointment slots for a specific test
 * Respects test constraints (fasting, duration, timing)
 * 
 * PWA: Cached with NetworkFirst strategy
 * Rate Limit: 60 requests/minute
 * 
 * Query params:
 * - testId: string (required)
 * - testType: 'lab' | 'imaging' (required)
 * - date: ISO date string (required)
 */
async function getHandler(req: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            )
        }

        const { searchParams } = new URL(req.url)
        const testId = searchParams.get('testId')
        const testType = searchParams.get('testType')
        const dateStr = searchParams.get('date')

        // Validate query params
        const validation = availableSlotsSchema.safeParse({
            testId,
            testType,
            date: dateStr
        })

        if (!validation.success) {
            return NextResponse.json(
                { error: 'Invalid parameters', details: validation.error.errors },
                { status: 400 }
            )
        }

        const { testId: validTestId, testType: validTestType, date } = validation.data

        // Get available slots using UnifiedAppointmentService
        const slots = await UnifiedAppointmentService.getAvailableSlotsForTest(
            user.tenantId,
            validTestId,
            validTestType,
            date
        )

        return NextResponse.json({ slots }, {
            headers: {
                'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120'
            }
        })
    } catch (error) {
        console.error('Error fetching available slots:', error)
        return NextResponse.json(
            { error: 'Failed to fetch available slots' },
            { status: 500 }
        )
    }
}

export const GET = withRateLimit(getHandler, RateLimitPresets.general)
