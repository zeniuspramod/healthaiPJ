/**
 * Tenant Metrics Update Cron API Route
 * 
 * This endpoint should be called hourly by an external cron service
 * (e.g., Vercel Cron, GitHub Actions, or any HTTP-based cron service)
 * 
 * Security:
 * - Requires CRON_SECRET environment variable to be set
 * - Pass the secret in the Authorization header or as a query parameter
 * 
 * Example usage:
 * - Vercel Cron: Configure in vercel.json
 * - Manual: curl -H "Authorization: Bearer YOUR_CRON_SECRET" https://your-domain.com/api/cron/tenant-metrics-update
 * - Query param: https://your-domain.com/api/cron/tenant-metrics-update?secret=YOUR_CRON_SECRET
 */

import { NextRequest, NextResponse } from 'next/server'
import { runTenantMetricsUpdateJob, validateJobAuthorization } from '@/lib/jobs/tenant-metrics-update-job'

export const dynamic = 'force-dynamic'
export const maxDuration = 60 // Maximum execution time in seconds (for Vercel)

export async function GET(request: NextRequest) {
    try {
        // Extract authorization
        const authHeader = request.headers.get('authorization')
        const cronSecret = request.nextUrl.searchParams.get('secret')

        // Validate authorization
        if (!validateJobAuthorization(authHeader, cronSecret)) {
            return NextResponse.json(
                {
                    error: 'Unauthorized',
                    message: 'Invalid or missing authorization credentials',
                },
                { status: 401 }
            )
        }

        // Run the job
        console.log('[Cron API] Starting tenant metrics update job...')
        const result = await runTenantMetricsUpdateJob()

        // Return result
        return NextResponse.json(
            {
                success: result.success,
                timestamp: result.timestamp,
                summary: {
                    tenantsProcessed: result.tenantsProcessed,
                    metricsUpdated: result.metricsUpdated,
                    errors: result.errors.length,
                },
                errors: result.errors,
            },
            { status: result.success ? 200 : 500 }
        )
    } catch (error) {
        console.error('[Cron API] Unexpected error:', error)
        return NextResponse.json(
            {
                error: 'Internal Server Error',
                message: error instanceof Error ? error.message : 'Unknown error',
            },
            { status: 500 }
        )
    }
}

export async function POST(request: NextRequest) {
    // Support POST method as well (some cron services prefer POST)
    return GET(request)
}
