import { NextRequest, NextResponse } from 'next/server'
import { HomeCollectionService } from '@healthai/services'
import { withRateLimit, RateLimitPresets } from '@healthai/services'
import { getCurrentUser } from '@/lib/auth'
import { z } from 'zod'

/**
 * Validation schema for check availability request
 */
const checkAvailabilitySchema = z.object({
    pincode: z.string().length(6, 'Pincode must be 6 digits'),
    date: z.string().datetime()
})

/**
 * POST /api/home-collection/check-availability
 * Check if home collection is available for a pincode and date
 * Body: { pincode: string, date: string }
 */
async function postHandler(request: NextRequest): Promise<NextResponse> {
    try {
        const user = await getCurrentUser()

        if (!user) {
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            )
        }

        const body = await request.json()

        // Validate request body
        const validation = checkAvailabilitySchema.safeParse(body)

        if (!validation.success) {
            return NextResponse.json(
                { error: 'Invalid request', details: validation.error.errors },
                { status: 400 }
            )
        }

        const { pincode, date: dateStr } = validation.data
        const date = new Date(dateStr)

        // Check availability
        const isAvailable = await HomeCollectionService.checkAvailability(
            user.tenantId,
            pincode,
            date
        )

        // If available, get slots
        let slots = []
        if (isAvailable) {
            slots = await HomeCollectionService.getAvailableSlots(
                user.tenantId,
                pincode,
                date
            )
        }

        return NextResponse.json({
            available: isAvailable,
            slots
        })
    } catch (error) {
        console.error('[API] Error checking home collection availability:', error)
        return NextResponse.json(
            { error: 'Failed to check availability' },
            { status: 500 }
        )
    }
}

export const POST = withRateLimit(postHandler, RateLimitPresets.common)
