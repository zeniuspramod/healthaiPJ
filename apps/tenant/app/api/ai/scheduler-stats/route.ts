import { NextRequest } from 'next/server'
import { successResponse, errorResponse, handleApiError } from '@/lib/api-utils'
import { auth } from '@/auth'
import { AISchedulerStatsService } from '@/lib/services/ai-scheduler-stats-service'

/**
 * GET /api/ai/scheduler-stats
 * Get AI scheduler statistics for the authenticated user's tenant
 * 
 * Query Parameters:
 * - date (optional): ISO 8601 date string, defaults to today
 * 
 * Requirements: 2.1, 2.2, 2.3, 2.4, 2.5
 */
export async function GET(request: NextRequest) {
    try {
        // Requirement 2.4: Authentication check
        const session = await auth()
        if (!session?.user) {
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        // Parse query parameters
        const { searchParams } = new URL(request.url)
        const dateParam = searchParams.get('date')

        // Requirement 2.5: Validate date parameter
        let targetDate: Date | undefined
        if (dateParam) {
            targetDate = new Date(dateParam)
            if (isNaN(targetDate.getTime())) {
                return errorResponse('Invalid date format', 400, 'INVALID_DATE')
            }
        }

        // Requirement 2.1: Get statistics for authenticated user's tenant
        const statsService = new AISchedulerStatsService()
        const stats = await statsService.getStats(session.user.tenantId, targetDate)

        // Requirement 2.3: Return zero values when no AI-scheduled appointments exist
        // (handled by the service layer)
        return successResponse(stats)
    } catch (error) {
        // Requirement 2.5: Handle database errors with 500 status
        return handleApiError(error)
    }
}
