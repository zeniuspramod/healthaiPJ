/**
 * Performance Monitoring Middleware
 * Tracks API response times, database query performance, and system metrics
 */

import { NextRequest, NextResponse } from 'next/server'
import { getConfig } from '../config/environment'

// ============================================
// TYPES
// ============================================

interface PerformanceMetrics {
  requestId: string
  method: string
  url: string
  userAgent?: string
  startTime: number
  endTime?: number
  duration?: number
  statusCode?: number
  contentLength?: number
  dbQueryCount?: number
  dbQueryTime?: number
  memoryUsage?: NodeJS.MemoryUsage
  cpuUsage?: NodeJS.CpuUsage
  tenantId?: string
  userId?: string
  error?: string
}

interface DatabaseMetrics {
  queryCount: number
  totalTime: number
  slowQueries: Array<{
    query: string
    duration: number
    timestamp: number
  }>
}

// ============================================
// PERFORMANCE TRACKER
// ============================================

class PerformanceTracker {
  private static metrics: Map<string, PerformanceMetrics> = new Map()
  private static dbMetrics: Map<string, DatabaseMetrics> = new Map()
  private static slowQueryThreshold = 1000 // 1 second

  /**
   * Start tracking a request
   */
  static startRequest(request: NextRequest): string {
    const requestId = this.generateRequestId()
    const startTime = Date.now()
    
    const metrics: PerformanceMetrics = {
      requestId,
      method: request.method,
      url: request.url,
      userAgent: request.headers.get('user-agent') || undefined,
      startTime,
    }

    this.metrics.set(requestId, metrics)
    
    // Initialize database metrics for this request
    this.dbMetrics.set(requestId, {
      queryCount: 0,
      totalTime: 0,
      slowQueries: []
    })

    return requestId
  }

  /**
   * End tracking a request
   */
  static endRequest(requestId: string, response: NextResponse, error?: Error): PerformanceMetrics | null {
    const metrics = this.metrics.get(requestId)
    if (!metrics) return null

    const endTime = Date.now()
    const duration = endTime - metrics.startTime
    const dbMetrics = this.dbMetrics.get(requestId)

    // Update metrics
    metrics.endTime = endTime
    metrics.duration = duration
    metrics.statusCode = response.status
    metrics.contentLength = this.getContentLength(response)
    metrics.dbQueryCount = dbMetrics?.queryCount || 0
    metrics.dbQueryTime = dbMetrics?.totalTime || 0
    metrics.memoryUsage = process.memoryUsage()
    metrics.error = error?.message

    // Log performance data
    this.logPerformanceData(metrics, dbMetrics)

    // Clean up
    this.metrics.delete(requestId)
    this.dbMetrics.delete(requestId)

    return metrics
  }

  /**
   * Track database query performance
   */
  static trackDatabaseQuery(requestId: string, query: string, duration: number) {
    const dbMetrics = this.dbMetrics.get(requestId)
    if (!dbMetrics) return

    dbMetrics.queryCount++
    dbMetrics.totalTime += duration

    // Track slow queries
    if (duration > this.slowQueryThreshold) {
      dbMetrics.slowQueries.push({
        query: this.sanitizeQuery(query),
        duration,
        timestamp: Date.now()
      })
    }
  }

  /**
   * Get current performance statistics
   */
  static getPerformanceStats(): {
    activeRequests: number
    averageResponseTime: number
    slowQueries: number
    memoryUsage: NodeJS.MemoryUsage
  } {
    return {
      activeRequests: this.metrics.size,
      averageResponseTime: this.calculateAverageResponseTime(),
      slowQueries: this.getSlowQueryCount(),
      memoryUsage: process.memoryUsage()
    }
  }

  /**
   * Generate unique request ID
   */
  private static generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }

  /**
   * Get content length from response
   */
  private static getContentLength(response: NextResponse): number | undefined {
    const contentLength = response.headers.get('content-length')
    return contentLength ? parseInt(contentLength) : undefined
  }

  /**
   * Log performance data
   */
  private static logPerformanceData(metrics: PerformanceMetrics, dbMetrics?: DatabaseMetrics) {
    const config = getConfig()
    
    // Only log in development or if monitoring is enabled
    if (config.isDevelopment || process.env.PERFORMANCE_MONITORING === 'true') {
      console.log('🚀 Performance Metrics:', {
        requestId: metrics.requestId,
        method: metrics.method,
        url: metrics.url,
        duration: `${metrics.duration}ms`,
        statusCode: metrics.statusCode,
        dbQueries: metrics.dbQueryCount,
        dbTime: `${metrics.dbQueryTime}ms`,
        memoryUsage: `${Math.round((metrics.memoryUsage?.heapUsed || 0) / 1024 / 1024)}MB`,
        slowQueries: dbMetrics?.slowQueries.length || 0
      })

      // Log slow queries separately
      if (dbMetrics?.slowQueries.length) {
        console.warn('🐌 Slow Queries Detected:', dbMetrics.slowQueries)
      }

      // Log performance warnings
      if (metrics.duration && metrics.duration > 5000) {
        console.warn(`⚠️ Slow Request: ${metrics.method} ${metrics.url} took ${metrics.duration}ms`)
      }

      if (metrics.memoryUsage && metrics.memoryUsage.heapUsed > 500 * 1024 * 1024) {
        console.warn(`⚠️ High Memory Usage: ${Math.round(metrics.memoryUsage.heapUsed / 1024 / 1024)}MB`)
      }
    }

    // In production, send to monitoring service (placeholder)
    if (config.isProduction && process.env.MONITORING_ENDPOINT) {
      this.sendToMonitoringService(metrics, dbMetrics)
    }
  }

  /**
   * Send metrics to external monitoring service
   */
  private static async sendToMonitoringService(metrics: PerformanceMetrics, dbMetrics?: DatabaseMetrics) {
    try {
      const monitoringEndpoint = process.env.MONITORING_ENDPOINT
      if (!monitoringEndpoint) return

      const payload = {
        timestamp: new Date().toISOString(),
        service: 'tenant-portal',
        metrics: {
          ...metrics,
          dbMetrics
        }
      }

      // Send to monitoring service (implement based on your monitoring solution)
      await fetch(monitoringEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.MONITORING_API_KEY}`
        },
        body: JSON.stringify(payload)
      })
    } catch (error) {
      console.error('Failed to send metrics to monitoring service:', error)
    }
  }

  /**
   * Sanitize SQL query for logging
   */
  private static sanitizeQuery(query: string): string {
    // Remove sensitive data and truncate long queries
    return query
      .replace(/('.*?'|".*?")/g, "'***'") // Replace string literals
      .replace(/\b\d+\b/g, 'N') // Replace numbers
      .substring(0, 200) // Truncate to 200 characters
  }

  /**
   * Calculate average response time from recent requests
   */
  private static calculateAverageResponseTime(): number {
    // This would typically be calculated from a sliding window of recent requests
    // For now, return 0 as placeholder
    return 0
  }

  /**
   * Get count of slow queries from recent requests
   */
  private static getSlowQueryCount(): number {
    let count = 0
    for (const dbMetrics of this.dbMetrics.values()) {
      count += dbMetrics.slowQueries.length
    }
    return count
  }
}

// ============================================
// MIDDLEWARE FUNCTION
// ============================================

/**
 * Performance monitoring middleware for Next.js API routes
 */
export function withPerformanceMonitoring<T extends any[]>(
  handler: (...args: T) => Promise<NextResponse>
) {
  return async (...args: T): Promise<NextResponse> => {
    const request = args[0] as NextRequest
    const requestId = PerformanceTracker.startRequest(request)
    
    try {
      const response = await handler(...args)
      PerformanceTracker.endRequest(requestId, response)
      
      // Add performance headers
      const metrics = PerformanceTracker['metrics'].get(requestId)
      response.headers.set('X-Request-ID', requestId)
      response.headers.set('X-Response-Time', `${metrics ? Date.now() - metrics.startTime : 0}ms`)
      
      return response
    } catch (error) {
      const errorResponse = NextResponse.json(
        { error: 'Internal Server Error' },
        { status: 500 }
      )
      
      PerformanceTracker.endRequest(requestId, errorResponse, error as Error)
      
      throw error
    }
  }
}

/**
 * Database query performance tracker
 */
export function trackDatabaseQuery(requestId: string, query: string, duration: number) {
  PerformanceTracker.trackDatabaseQuery(requestId, query, duration)
}

/**
 * Get current performance statistics
 */
export function getPerformanceStats() {
  return PerformanceTracker.getPerformanceStats()
}

// ============================================
// EXPORTS
// ============================================

export default PerformanceTracker
export { PerformanceTracker }
export type { PerformanceMetrics, DatabaseMetrics }
