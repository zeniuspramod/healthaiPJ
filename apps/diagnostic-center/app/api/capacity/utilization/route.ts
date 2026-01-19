import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { CapacityService, withRateLimit, RateLimitPresets } from '@healthai/services'

/**
 * GET /api/capacity/utilization
 * Get capacity utilization statistics
 * 
 * PWA: Cached with NetworkFirst strategy
 * Rate Limit: 60 requests/minute
 * 
 * Returns:
 * - todayUsed, todayTotal
 * - weekUsed, weekTotal
 * - monthUsed, monthTotal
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

        // Get today's date
        const today = new Date()
        today.setHours(0, 0, 0, 0)

        // Get start of week (Monday)
        const startOfWeek = new Date(today)
        const day = startOfWeek.getDay()
        const diff = startOfWeek.getDate() - day + (day === 0 ? -6 : 1)
        startOfWeek.setDate(diff)

        // Get start of next month
        const startOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1)

        // Use CapacityService to get actual utilization
        // TODO: Implement actual capacity calculation methods in CapacityService
        // For now, return empty stats until service methods are implemented
        const stats = {
            todayUsed: 0,
            todayTotal: 0,
            weekUsed: 0,
            weekTotal: 0,
            monthUsed: 0,
            monthTotal: 0
        }

        return NextResponse.json(stats, {
            headers: {
                'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600'
            }
        })
    } catch (error) {
        console.error('Error fetching capacity utilization:', error)
        return NextResponse.json(
            { error: 'Failed to fetch capacity utilization' },
            { status: 500 }
        )
    }
}

export const GET = withRateLimit(getHandler, RateLimitPresets.general)
