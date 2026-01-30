import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/auth'
import { CrossPortalConsistencyValidator } from '@/lib/validation/cross-portal-consistency'
import { successResponse, errorResponse, handleApiError } from '@/lib/api-utils'

/**
 * GET /api/admin/validation/cross-portal-consistency
 * Validate authentication consistency between tenant and diagnostic portals
 * Requirements: 2.5
 */
export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user) {
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        // Only allow admin users to run consistency validation
        if (user.role !== 'admin' && user.role !== 'super_admin') {
            return errorResponse('Insufficient permissions', 403, 'FORBIDDEN')
        }

        console.log('[CrossPortalConsistency] Running validation...')

        // Run consistency validation
        const validationResult = await CrossPortalConsistencyValidator.validateAuthFlowConsistency()
        const comparison = await CrossPortalConsistencyValidator.compareAuthFlows()
        const report = await CrossPortalConsistencyValidator.generateConsistencyReport()

        return successResponse({
            validation: validationResult,
            comparison,
            report,
            timestamp: new Date().toISOString(),
            runBy: user.email
        })

    } catch (error) {
        console.error('[CrossPortalConsistency] Validation error:', error)
        return handleApiError(error)
    }
}

/**
 * POST /api/admin/validation/cross-portal-consistency
 * Run consistency validation and optionally fix issues
 * Requirements: 2.5
 */
export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user) {
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        // Only allow admin users to run consistency validation
        if (user.role !== 'admin' && user.role !== 'super_admin') {
            return errorResponse('Insufficient permissions', 403, 'FORBIDDEN')
        }

        const body = await request.json()
        const { autoFix = false } = body

        console.log('[CrossPortalConsistency] Running validation with autoFix:', autoFix)

        // Run validation
        const validationResult = await CrossPortalConsistencyValidator.validateAuthFlowConsistency()
        
        let fixResults: string[] = []

        if (autoFix && !validationResult.isConsistent) {
            // In a real implementation, you would implement auto-fix logic here
            // For now, we'll just log what would be fixed
            fixResults = validationResult.recommendations.map(rec => `Would fix: ${rec}`)
            console.log('[CrossPortalConsistency] Auto-fix recommendations:', fixResults)
        }

        return successResponse({
            validation: validationResult,
            autoFixApplied: autoFix,
            fixResults,
            timestamp: new Date().toISOString(),
            runBy: user.email
        })

    } catch (error) {
        console.error('[CrossPortalConsistency] Validation error:', error)
        return handleApiError(error)
    }
}
