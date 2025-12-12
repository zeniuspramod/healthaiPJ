import { NextRequest, NextResponse } from 'next/server'
import { protectExternalApiRoute, requireCaller, rateLimit, combineExternalMiddleware } from '@/lib/middleware/external-api-auth'
import { MetricsReporterService } from '@/lib/services/metrics-reporter-service'
import { UsageMetrics } from '@/lib/api-clients/super-admin-client'

/**
 * GET /api/external/metrics/usage
 * 
 * Returns usage metrics for the tenant portal.
 * This endpoint is called by the Super Admin Portal to collect usage statistics.
 * 
 * Authentication: Requires valid API key from Super Admin Portal
 * Rate Limit: 1000 requests per hour
 * 
 * Query Parameters:
 * - tenantId (optional): Specific tenant ID to get metrics for. If not provided, returns aggregated metrics.
 * 
 * Response:
 * {
 *   "success": true,
 *   "data": {
 *     "activeUsers": 45,
 *     "totalUsers": 120,
 *     "storageUsedMB": 2048.5,
 *     "apiCallsToday": 1250,
 *     "lastActivityAt": "2023-12-12T10:30:00Z"
 *   }
 * }
 */
export const GET = protectExternalApiRoute(
  combineExternalMiddleware(
    requireCaller(['super-admin']),
    rateLimit(1000) // 1000 requests per hour for super admin
  )(async (request: NextRequest, { authenticatedCaller }) => {
    try {
      const { searchParams } = new URL(request.url)
      const tenantId = searchParams.get('tenantId')

      let usageMetrics: UsageMetrics

      if (tenantId) {
        // Get metrics for specific tenant
        usageMetrics = await MetricsReporterService.calculateUsage(tenantId)
      } else {
        // Get aggregated metrics across all tenants
        usageMetrics = await MetricsReporterService.calculateAggregatedUsage()
      }

      return NextResponse.json({
        success: true,
        data: usageMetrics,
      })

    } catch (error) {
      console.error('Error retrieving usage metrics:', error)
      
      return NextResponse.json({
        success: false,
        error: {
          code: 'METRICS_ERROR',
          message: 'Failed to retrieve usage metrics',
          details: process.env.NODE_ENV === 'development' ? error : undefined,
        }
      }, { status: 500 })
    }
  })
)

/**
 * POST /api/external/metrics/usage
 * 
 * Allows external systems to report usage metrics (for future use)
 * Currently not implemented but reserved for future functionality
 */
export const POST = protectExternalApiRoute(
  combineExternalMiddleware(
    requireCaller(['super-admin']),
    rateLimit(100) // Lower rate limit for POST operations
  )(async (request: NextRequest, { authenticatedCaller }) => {
    return NextResponse.json({
      success: false,
      error: {
        code: 'NOT_IMPLEMENTED',
        message: 'POST /api/external/metrics/usage is not yet implemented',
      }
    }, { status: 501 })
  })
)