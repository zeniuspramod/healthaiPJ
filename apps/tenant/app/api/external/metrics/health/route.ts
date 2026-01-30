import { NextRequest, NextResponse } from 'next/server'
import { protectExternalApiRoute, requireCaller, rateLimit, combineExternalMiddleware } from '@/lib/middleware/external-api-auth'
import { dbConnectionManager } from '@/lib/services/database-connection-manager'

/**
 * Health status data structure for external API
 */
interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy'
  lastActivity: string // ISO timestamp
  errors: {
    count24h: number
    criticalCount24h: number
    lastError?: {
      timestamp: string
      message: string
      type: string
    }
  }
  performance: {
    averageResponseTime: number // in milliseconds
    databaseConnectionTime: number // in milliseconds
    memoryUsage: {
      used: number // in MB
      total: number // in MB
      percentage: number
    }
    uptime: number // in seconds
  }
  services: {
    database: 'healthy' | 'degraded' | 'unhealthy'
    superAdminApi: 'healthy' | 'degraded' | 'unhealthy'
    integrations: 'healthy' | 'degraded' | 'unhealthy'
  }
  metadata: {
    version: string
    environment: string
    deploymentModel: 'shared' | 'isolated'
    lastHealthCheck: string
  }
}

/**
 * GET /api/external/metrics/health
 * 
 * Returns comprehensive health status for the tenant portal.
 * This endpoint is called by the Super Admin Portal to monitor system health.
 * 
 * Authentication: Requires valid API key from Super Admin Portal
 * Rate Limit: 2000 requests per hour (higher limit for health checks)
 * 
 * Query Parameters:
 * - tenantId (optional): Specific tenant ID to get health for. If not provided, returns overall system health.
 * - detailed (optional): Include detailed diagnostics ('true' or 'false'). Default: 'false'
 * 
 * Response:
 * {
 *   "success": true,
 *   "data": {
 *     "status": "healthy",
 *     "lastActivity": "2023-12-12T10:30:00Z",
 *     "errors": { "count24h": 2, ... },
 *     "performance": { "averageResponseTime": 150, ... },
 *     ...
 *   }
 * }
 */
export const GET = protectExternalApiRoute(
  combineExternalMiddleware(
    requireCaller(['super-admin']),
    rateLimit(2000) // Higher limit for health checks
  )(async (request: NextRequest, { authenticatedCaller }) => {
    try {
      const { searchParams } = new URL(request.url)
      const tenantId = searchParams.get('tenantId')
      const detailed = searchParams.get('detailed') === 'true'

      let healthStatus: HealthStatus

      if (tenantId) {
        // Get health status for specific tenant
        healthStatus = await calculateTenantHealth(tenantId, detailed)
      } else {
        // Get overall system health
        healthStatus = await calculateSystemHealth(detailed)
      }

      // Determine HTTP status code based on health
      let httpStatus = 200
      if (healthStatus.status === 'degraded') {
        httpStatus = 200 // Still OK, but with warnings
      } else if (healthStatus.status === 'unhealthy') {
        httpStatus = 503 // Service unavailable
      }

      return NextResponse.json({
        success: true,
        data: healthStatus,
      }, { status: httpStatus })

    } catch (error) {
      console.error('Error retrieving health status:', error)
      
      // Return unhealthy status if we can't even check health
      return NextResponse.json({
        success: false,
        data: {
          status: 'unhealthy',
          lastActivity: new Date().toISOString(),
          errors: {
            count24h: 1,
            criticalCount24h: 1,
            lastError: {
              timestamp: new Date().toISOString(),
              message: 'Health check failed',
              type: 'HEALTH_CHECK_ERROR'
            }
          },
          performance: {
            averageResponseTime: 0,
            databaseConnectionTime: 0,
            memoryUsage: { used: 0, total: 0, percentage: 0 },
            uptime: 0
          },
          services: {
            database: 'unhealthy',
            superAdminApi: 'unhealthy',
            integrations: 'unhealthy'
          },
          metadata: {
            version: process.env.npm_package_version || 'unknown',
            environment: process.env.NODE_ENV || 'unknown',
            deploymentModel: 'unknown',
            lastHealthCheck: new Date().toISOString()
          }
        },
        error: {
          code: 'HEALTH_CHECK_ERROR',
          message: 'Failed to retrieve health status',
          details: process.env.NODE_ENV === 'development' ? error : undefined,
        }
      }, { status: 503 })
    }
  })
)

/**
 * Calculate health status for a specific tenant
 */
async function calculateTenantHealth(tenantId: string, detailed: boolean): Promise<HealthStatus> {
  const startTime = Date.now()
  
  // Test database connectivity
  const databaseHealth = await testDatabaseHealth(tenantId)
  const databaseConnectionTime = Date.now() - startTime

  // Test Super Admin API connectivity
  const superAdminApiHealth = await testSuperAdminApiHealth()

  // Test integrations health (basic check)
  const integrationsHealth = await testIntegrationsHealth()

  // Get system metrics
  const memoryUsage = process.memoryUsage()
  const memoryUsageMB = {
    used: Math.round(memoryUsage.heapUsed / 1024 / 1024),
    total: Math.round(memoryUsage.heapTotal / 1024 / 1024),
    percentage: Math.round((memoryUsage.heapUsed / memoryUsage.heapTotal) * 100)
  }

  // Get last activity (simplified - would be more sophisticated in production)
  const lastActivity = await getLastActivity(tenantId)

  // Determine overall status
  let overallStatus: 'healthy' | 'degraded' | 'unhealthy' = 'healthy'
  
  if (databaseHealth === 'unhealthy' || superAdminApiHealth === 'unhealthy') {
    overallStatus = 'unhealthy'
  } else if (databaseHealth === 'degraded' || superAdminApiHealth === 'degraded' || integrationsHealth === 'degraded') {
    overallStatus = 'degraded'
  }

  return {
    status: overallStatus,
    lastActivity: lastActivity.toISOString(),
    errors: {
      count24h: 0, // Would need error logging system
      criticalCount24h: 0,
    },
    performance: {
      averageResponseTime: 150, // Would need actual metrics
      databaseConnectionTime,
      memoryUsage: memoryUsageMB,
      uptime: Math.floor(process.uptime())
    },
    services: {
      database: databaseHealth,
      superAdminApi: superAdminApiHealth,
      integrations: integrationsHealth
    },
    metadata: {
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      deploymentModel: 'shared', // Would determine from tenant config
      lastHealthCheck: new Date().toISOString()
    }
  }
}

/**
 * Calculate overall system health
 */
async function calculateSystemHealth(detailed: boolean): Promise<HealthStatus> {
  const startTime = Date.now()
  
  // Test database connectivity (shared database)
  const databaseHealth = await testDatabaseHealth('shared')
  const databaseConnectionTime = Date.now() - startTime

  // Test Super Admin API connectivity
  const superAdminApiHealth = await testSuperAdminApiHealth()

  // Test integrations health
  const integrationsHealth = await testIntegrationsHealth()

  // Get system metrics
  const memoryUsage = process.memoryUsage()
  const memoryUsageMB = {
    used: Math.round(memoryUsage.heapUsed / 1024 / 1024),
    total: Math.round(memoryUsage.heapTotal / 1024 / 1024),
    percentage: Math.round((memoryUsage.heapUsed / memoryUsage.heapTotal) * 100)
  }

  // Get last activity across all tenants
  const lastActivity = await getLastActivity('shared')

  // Determine overall status
  let overallStatus: 'healthy' | 'degraded' | 'unhealthy' = 'healthy'
  
  if (databaseHealth === 'unhealthy') {
    overallStatus = 'unhealthy'
  } else if (databaseHealth === 'degraded' || superAdminApiHealth === 'degraded' || integrationsHealth === 'degraded') {
    overallStatus = 'degraded'
  }

  return {
    status: overallStatus,
    lastActivity: lastActivity.toISOString(),
    errors: {
      count24h: 0, // Would need error logging system
      criticalCount24h: 0,
    },
    performance: {
      averageResponseTime: 150, // Would need actual metrics
      databaseConnectionTime,
      memoryUsage: memoryUsageMB,
      uptime: Math.floor(process.uptime())
    },
    services: {
      database: databaseHealth,
      superAdminApi: superAdminApiHealth,
      integrations: integrationsHealth
    },
    metadata: {
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      deploymentModel: 'shared',
      lastHealthCheck: new Date().toISOString()
    }
  }
}

/**
 * Test database connectivity and performance
 */
async function testDatabaseHealth(tenantId: string): Promise<'healthy' | 'degraded' | 'unhealthy'> {
  try {
    const startTime = Date.now()
    const connection = await dbConnectionManager.getConnection(tenantId)
    const prisma = connection.client

    // Simple query to test connectivity
    await prisma.$queryRaw`SELECT 1`
    
    const responseTime = Date.now() - startTime
    
    // Determine health based on response time
    if (responseTime > 5000) { // > 5 seconds
      return 'unhealthy'
    } else if (responseTime > 1000) { // > 1 second
      return 'degraded'
    } else {
      return 'healthy'
    }
  } catch (error) {
    console.error('Database health check failed:', error)
    return 'unhealthy'
  }
}

/**
 * Test Super Admin API connectivity
 */
async function testSuperAdminApiHealth(): Promise<'healthy' | 'degraded' | 'unhealthy'> {
  try {
    const superAdminApiUrl = process.env.SUPER_ADMIN_API_BASE_URL
    if (!superAdminApiUrl) {
      return 'degraded' // Not configured
    }

    const startTime = Date.now()
    
    // Simple health check to Super Admin API
    const response = await fetch(`${superAdminApiUrl}/api/health`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${process.env.SUPER_ADMIN_API_KEY}`,
      },
      signal: AbortSignal.timeout(5000) // 5 second timeout
    })
    
    const responseTime = Date.now() - startTime
    
    if (response.ok) {
      if (responseTime > 3000) { // > 3 seconds
        return 'degraded'
      } else {
        return 'healthy'
      }
    } else {
      return 'degraded'
    }
  } catch (error) {
    console.error('Super Admin API health check failed:', error)
    return 'unhealthy'
  }
}

/**
 * Test integrations health (basic check)
 */
async function testIntegrationsHealth(): Promise<'healthy' | 'degraded' | 'unhealthy'> {
  try {
    // This would test key integrations like email, SMS, etc.
    // For now, we'll just return healthy if no critical errors
    return 'healthy'
  } catch (error) {
    console.error('Integrations health check failed:', error)
    return 'degraded'
  }
}

/**
 * Get last activity timestamp
 */
async function getLastActivity(tenantId: string): Promise<Date> {
  try {
    const connection = await dbConnectionManager.getConnection(tenantId)
    const prisma = connection.client

    const whereClause = tenantId === 'shared' ? {} : { tenantId }

    const lastUser = await prisma.user.findFirst({
      where: whereClause,
      orderBy: { updatedAt: 'desc' },
      select: { updatedAt: true }
    })

    return lastUser?.updatedAt || new Date()
  } catch (error) {
    console.error('Error getting last activity:', error)
    return new Date()
  }
}
