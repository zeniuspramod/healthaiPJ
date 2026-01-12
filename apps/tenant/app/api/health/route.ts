import { NextRequest, NextResponse } from 'next/server'
import { getConfig, validateConfig } from '@/lib/config/environment'
import { getPerformanceStats } from '@/lib/middleware/performance-monitoring'

/**
 * Health Check Endpoint
 * Provides application health status and performance metrics for deployment monitoring
 */
export async function GET(request: NextRequest) {
  try {
    const startTime = Date.now()
    
    // Basic health checks
    const checks = {
      timestamp: new Date().toISOString(),
      status: 'healthy',
      version: process.env.npm_package_version || '1.0.0',
      environment: process.env.NODE_ENV || 'development',
      uptime: process.uptime(),
      performance: getPerformanceStats(),
      memory: {
        usage: process.memoryUsage(),
        formatted: {
          heapUsed: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB`,
          heapTotal: `${Math.round(process.memoryUsage().heapTotal / 1024 / 1024)}MB`,
          external: `${Math.round(process.memoryUsage().external / 1024 / 1024)}MB`,
          rss: `${Math.round(process.memoryUsage().rss / 1024 / 1024)}MB`,
        }
      },
      checks: {
        configuration: false,
        database: false,
        redis: false,
        auth: false,
        performance: false,
      },
      errors: [] as string[],
    }

    // 1. Configuration validation
    try {
      const configValidation = validateConfig()
      checks.checks.configuration = configValidation.valid
      if (!configValidation.valid) {
        checks.errors.push(`Configuration: ${configValidation.errors.join(', ')}`)
      }
    } catch (error) {
      checks.checks.configuration = false
      checks.errors.push(`Configuration: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }

    // 2. Database connectivity check
    try {
      const { getApplicationClient } = await import('@healthai/database')
      const db = getApplicationClient()
      const dbStartTime = Date.now()
      await db.$queryRaw`SELECT 1`
      const dbResponseTime = Date.now() - dbStartTime
      checks.checks.database = true
      
      // Add database performance info
      ;(checks as any).databaseResponseTime = `${dbResponseTime}ms`
    } catch (error) {
      checks.checks.database = false
      checks.errors.push(`Database: ${error instanceof Error ? error.message : 'Connection failed'}`)
    }

    // 3. Redis connectivity check (optional)
    try {
      const config = getConfig()
      if (config.redis.host) {
        // Basic Redis check - we'll implement this when Redis client is available
        checks.checks.redis = true // Assume healthy for now
      } else {
        checks.checks.redis = true // Not configured, so consider healthy
      }
    } catch (error) {
      checks.checks.redis = false
      checks.errors.push(`Redis: ${error instanceof Error ? error.message : 'Connection failed'}`)
    }

    // 4. Auth Gateway connectivity check
    try {
      const config = getConfig()
      const authStartTime = Date.now()
      const response = await fetch(`${config.auth.authGatewayUrl}/health`, {
        method: 'GET',
        headers: {
          'User-Agent': 'tenant-portal-health-check',
        },
        signal: AbortSignal.timeout(5000), // 5 second timeout
      })
      const authResponseTime = Date.now() - authStartTime
      checks.checks.auth = response.ok
      
      // Add auth gateway performance info
      ;(checks as any).authGatewayResponseTime = `${authResponseTime}ms`
      
      if (!response.ok) {
        checks.errors.push(`Auth Gateway: HTTP ${response.status}`)
      }
    } catch (error) {
      checks.checks.auth = false
      checks.errors.push(`Auth Gateway: ${error instanceof Error ? error.message : 'Connection failed'}`)
    }

    // 5. Performance health check
    try {
      const perfStats = checks.performance
      const memoryUsageMB = perfStats.memoryUsage.heapUsed / 1024 / 1024
      
      // Performance thresholds
      const performanceHealthy = 
        memoryUsageMB < 500 && // Less than 500MB heap usage
        perfStats.activeRequests < 100 && // Less than 100 active requests
        perfStats.slowQueries < 10 // Less than 10 slow queries
      
      checks.checks.performance = performanceHealthy
      
      if (!performanceHealthy) {
        const issues = []
        if (memoryUsageMB >= 500) issues.push(`High memory usage: ${Math.round(memoryUsageMB)}MB`)
        if (perfStats.activeRequests >= 100) issues.push(`High active requests: ${perfStats.activeRequests}`)
        if (perfStats.slowQueries >= 10) issues.push(`Slow queries detected: ${perfStats.slowQueries}`)
        checks.errors.push(`Performance: ${issues.join(', ')}`)
      }
    } catch (error) {
      checks.checks.performance = false
      checks.errors.push(`Performance: ${error instanceof Error ? error.message : 'Monitoring failed'}`)
    }

    // Determine overall health status
    const allChecksHealthy = Object.values(checks.checks).every(check => check === true)
    checks.status = allChecksHealthy ? 'healthy' : 'degraded'

    // Add response time
    const responseTime = Date.now() - startTime
    
    const response = {
      ...checks,
      responseTime: `${responseTime}ms`,
    }

    // Return appropriate HTTP status
    const httpStatus = allChecksHealthy ? 200 : 503

    return NextResponse.json(response, { 
      status: httpStatus,
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    })

  } catch (error) {
    return NextResponse.json(
      {
        timestamp: new Date().toISOString(),
        status: 'unhealthy',
        error: error instanceof Error ? error.message : 'Unknown error',
        version: process.env.npm_package_version || '1.0.0',
        environment: process.env.NODE_ENV || 'development',
      },
      { status: 500 }
    )
  }
}

/**
 * Simple ping endpoint for basic availability checks
 */
export async function HEAD(request: NextRequest) {
  return new NextResponse(null, { status: 200 })
}