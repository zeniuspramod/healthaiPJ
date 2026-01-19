import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getDiagnosticTenantContext } from '@healthai/database'
import { withRateLimit, RateLimitPresets } from '@healthai/services'
import { z } from 'zod'

// Validation schema
const querySchema = z.object({
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    serviceType: z.enum(['lab', 'imaging', 'both']).optional()
})

/**
 * GET /api/capacity/blocks
 * Fetch capacity blocks for a date range
 * 
 * PWA: Online-only operation
 * Rate Limit: 60 requests/minute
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
        const params = {
            startDate: searchParams.get('startDate') || undefined,
            endDate: searchParams.get('endDate') || undefined,
            serviceType: searchParams.get('serviceType') as 'lab' | 'imaging' | 'both' | undefined
        }

        const validatedParams = querySchema.parse(params)
        const { db } = await getDiagnosticTenantContext(user.tenantId)

        // Default to today if no dates provided
        const startDate = validatedParams.startDate
            ? new Date(validatedParams.startDate)
            : new Date()
        startDate.setHours(0, 0, 0, 0)

        const endDate = validatedParams.endDate
            ? new Date(validatedParams.endDate)
            : new Date(startDate)
        endDate.setHours(23, 59, 59, 999)

        // Build where clause
        const where: any = {
            tenantId: user.tenantId,
            date: {
                gte: startDate,
                lte: endDate
            }
        }

        // Filter by service type if specified
        if (validatedParams.serviceType && validatedParams.serviceType !== 'both') {
            where.serviceType = validatedParams.serviceType
        }

        const blocks = await db.capacityBlock.findMany({
            where,
            orderBy: [
                { date: 'asc' },
                { serviceType: 'asc' },
                { hourBlock: 'asc' }
            ]
        })

        return NextResponse.json(blocks, {
            headers: {
                'Cache-Control': 'no-store'
            }
        })
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: 'Validation error', details: error.errors },
                { status: 400 }
            )
        }

        console.error('Error fetching capacity blocks:', error)
        return NextResponse.json(
            { error: 'Failed to fetch capacity blocks' },
            { status: 500 }
        )
    }
}

export const GET = withRateLimit(getHandler, RateLimitPresets.general)
