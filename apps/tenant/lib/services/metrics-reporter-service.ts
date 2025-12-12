import { getSuperAdminApiClient, UsageMetrics } from '@/lib/api-clients/super-admin-client'
import { dbConnectionManager } from '@/lib/services/database-connection-manager'

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface MetricsCalculationResult {
  activeUsers: number
  totalUsers: number
  storageUsedMB: number
  apiCallsToday: number
  lastActivityAt: Date
}

export interface MetricsReportingConfig {
  interval: number // in milliseconds
  enabled: boolean
  retryAttempts: number
  retryDelay: number // in milliseconds
}

// ============================================
// METRICS REPORTER SERVICE
// ============================================

export class MetricsReporterService {
  private static reportingIntervals: Map<string, NodeJS.Timeout> = new Map()
  private static defaultConfig: MetricsReportingConfig = {
    interval: 15 * 60 * 1000, // 15 minutes
    enabled: true,
    retryAttempts: 3,
    retryDelay: 5000, // 5 seconds
  }

  /**
   * Report usage metrics to Super Admin Portal
   * CRITICAL: ALL queries include tenantId filter regardless of deployment model
   */
  static async reportMetrics(tenantId: string): Promise<void> {
    try {
      // Calculate current usage metrics
      const metrics = await this.calculateUsage(tenantId)
      
      // Get Super Admin API client
      const client = await getSuperAdminApiClient(tenantId)
      
      // Report metrics to Super Admin Portal
      await client.reportMetrics(tenantId, metrics)
      
      console.info(`Successfully reported metrics for tenant ${tenantId}`)
    } catch (error) {
      console.error(`Failed to report metrics for tenant ${tenantId}:`, error)
      
      // Don't throw error - metrics reporting should not break the application
      // The Super Admin API client already handles retries and graceful degradation
    }
  }

  /**
   * Calculate aggregated usage metrics across all tenants
   * This is used by the Super Admin Portal to get overall system metrics
   */
  static async calculateAggregatedUsage(): Promise<UsageMetrics> {
    try {
      // Use shared database connection for aggregated metrics
      const connection = await dbConnectionManager.getConnection('shared')
      const prisma = connection.client

      // Calculate aggregated metrics across all tenants
      const [
        totalUsers,
        activeUsers,
        totalApiCalls,
        lastActivity
      ] = await Promise.all([
        // Total users across all tenants
        prisma.user.count(),
        
        // Active users (users with activity in last 24 hours)
        prisma.user.count({
          where: {
            updatedAt: {
              gte: new Date(Date.now() - 24 * 60 * 60 * 1000)
            }
          }
        }),
        
        // Total API calls today (if we have an API log table)
        // For now, we'll estimate based on user activity
        prisma.user.count({
          where: {
            updatedAt: {
              gte: new Date(new Date().setHours(0, 0, 0, 0))
            }
          }
        }),
        
        // Last activity timestamp
        prisma.user.findFirst({
          orderBy: { updatedAt: 'desc' },
          select: { updatedAt: true }
        })
      ])

      // Estimate storage usage (this would be more accurate with actual file storage metrics)
      // For now, estimate based on record counts
      const [patientCount, appointmentCount, recordCount] = await Promise.all([
        prisma.patient.count(),
        prisma.appointment.count(),
        prisma.medicalRecord.count()
      ])

      // Rough estimation: 1KB per patient, 0.5KB per appointment, 2KB per medical record
      const estimatedStorageMB = (patientCount * 1 + appointmentCount * 0.5 + recordCount * 2) / 1024

      return {
        activeUsers,
        totalUsers,
        storageUsedMB: Math.round(estimatedStorageMB * 100) / 100, // Round to 2 decimal places
        apiCallsToday: totalApiCalls * 10, // Rough estimate: 10 API calls per active user
        lastActivityAt: lastActivity?.updatedAt || new Date()
      }

    } catch (error) {
      console.error('Error calculating aggregated usage metrics:', error)
      
      // Return default metrics on error
      return {
        activeUsers: 0,
        totalUsers: 0,
        storageUsedMB: 0,
        apiCallsToday: 0,
        lastActivityAt: new Date()
      }
    }
  }

  /**
   * Calculate current usage metrics for a tenant
   * CRITICAL: ALL queries include tenantId filter regardless of deployment model
   */
  static async calculateUsage(tenantId: string): Promise<UsageMetrics> {
    try {
      // Get database connection for this tenant
      const connection = await dbConnectionManager.getConnection(tenantId)
      const prisma = connection.client

      // Calculate metrics with tenant filtering
      const [
        totalUsers,
        activeUsers,
        recentActivity,
        // Note: Storage calculation would need to be implemented based on actual file storage
        // For now, we'll use a placeholder or get from tenant metrics table
      ] = await Promise.all([
        // Total users for this tenant
        prisma.user.count({
          where: {
            tenantId, // REQUIRED: Tenant isolation
          },
        }),
        
        // Active users (users with activity in last 24 hours)
        prisma.user.count({
          where: {
            tenantId, // REQUIRED: Tenant isolation
            isActive: true,
            // Note: We'd need a lastActivityAt field to properly calculate this
            // For now, we'll use isActive as a proxy
          },
        }),
        
        // Get most recent activity timestamp
        prisma.user.findFirst({
          where: {
            tenantId, // REQUIRED: Tenant isolation
            updatedAt: {
              gte: new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24 hours
            },
          },
          orderBy: {
            updatedAt: 'desc',
          },
          select: {
            updatedAt: true,
          },
        }),
      ])

      // Calculate storage used (placeholder - would need actual implementation)
      const storageUsedMB = 0 // TODO: Implement actual storage calculation

      // Calculate API calls today (placeholder - would need actual implementation)
      const apiCallsToday = 0 // TODO: Implement actual API call tracking

      // Get last activity timestamp
      const lastActivityAt = recentActivity?.updatedAt || new Date()

      return {
        activeUsers,
        totalUsers,
        storageUsedMB,
        apiCallsToday,
        lastActivityAt,
      }
    } catch (error) {
      console.error(`Failed to calculate usage metrics for tenant ${tenantId}:`, error)
      
      // Return default metrics on error
      return {
        activeUsers: 0,
        totalUsers: 0,
        storageUsedMB: 0,
        apiCallsToday: 0,
        lastActivityAt: new Date(),
      }
    }
  }

  /**
   * Schedule periodic metrics reporting for a tenant
   */
  static scheduleReporting(
    tenantId: string, 
    config: Partial<MetricsReportingConfig> = {}
  ): void {
    const finalConfig = { ...this.defaultConfig, ...config }
    
    if (!finalConfig.enabled) {
      console.info(`Metrics reporting disabled for tenant ${tenantId}`)
      return
    }

    // Clear existing interval if any
    this.stopReporting(tenantId)

    // Schedule new interval
    const intervalId = setInterval(async () => {
      await this.reportMetricsWithRetry(tenantId, finalConfig.retryAttempts, finalConfig.retryDelay)
    }, finalConfig.interval)

    this.reportingIntervals.set(tenantId, intervalId)
    
    console.info(
      `Scheduled metrics reporting for tenant ${tenantId} every ${finalConfig.interval / 1000} seconds`
    )
  }

  /**
   * Stop scheduled metrics reporting for a tenant
   */
  static stopReporting(tenantId: string): void {
    const intervalId = this.reportingIntervals.get(tenantId)
    
    if (intervalId) {
      clearInterval(intervalId)
      this.reportingIntervals.delete(tenantId)
      console.info(`Stopped metrics reporting for tenant ${tenantId}`)
    }
  }

  /**
   * Stop all scheduled metrics reporting
   */
  static stopAllReporting(): void {
    for (const [tenantId, intervalId] of this.reportingIntervals.entries()) {
      clearInterval(intervalId)
      console.info(`Stopped metrics reporting for tenant ${tenantId}`)
    }
    
    this.reportingIntervals.clear()
  }

  /**
   * Get reporting status for all tenants
   */
  static getReportingStatus(): { tenantId: string; isActive: boolean }[] {
    const allTenants = Array.from(this.reportingIntervals.keys())
    
    return allTenants.map(tenantId => ({
      tenantId,
      isActive: this.reportingIntervals.has(tenantId),
    }))
  }

  /**
   * Report metrics with retry logic
   */
  private static async reportMetricsWithRetry(
    tenantId: string,
    maxRetries: number,
    retryDelay: number
  ): Promise<void> {
    let lastError: Error | null = null

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        await this.reportMetrics(tenantId)
        return // Success
      } catch (error) {
        lastError = error as Error
        
        if (attempt < maxRetries) {
          console.warn(
            `Metrics reporting failed for tenant ${tenantId} (attempt ${attempt + 1}/${maxRetries + 1}), retrying in ${retryDelay}ms:`,
            error
          )
          
          // Wait before retrying
          await new Promise(resolve => setTimeout(resolve, retryDelay))
        }
      }
    }

    // All retries failed
    console.error(
      `Metrics reporting failed for tenant ${tenantId} after ${maxRetries + 1} attempts:`,
      lastError
    )
  }

  /**
   * Force immediate metrics report for a tenant (bypasses schedule)
   */
  static async forceReport(tenantId: string): Promise<void> {
    console.info(`Force reporting metrics for tenant ${tenantId}`)
    await this.reportMetrics(tenantId)
  }

  /**
   * Batch report metrics for multiple tenants
   */
  static async batchReport(tenantIds: string[]): Promise<void> {
    console.info(`Batch reporting metrics for ${tenantIds.length} tenants`)
    
    // Process in parallel with concurrency limit
    const concurrency = 5
    const chunks = []
    
    for (let i = 0; i < tenantIds.length; i += concurrency) {
      chunks.push(tenantIds.slice(i, i + concurrency))
    }
    
    for (const chunk of chunks) {
      const promises = chunk.map(tenantId => this.reportMetrics(tenantId))
      await Promise.all(promises)
    }
    
    console.info(`Completed batch metrics reporting for ${tenantIds.length} tenants`)
  }

  /**
   * Get detailed metrics for a tenant (for debugging)
   */
  static async getDetailedMetrics(tenantId: string): Promise<{
    calculated: MetricsCalculationResult
    lastReported?: Date
    reportingActive: boolean
  }> {
    const calculated = await this.calculateUsage(tenantId)
    const reportingActive = this.reportingIntervals.has(tenantId)
    
    return {
      calculated,
      reportingActive,
      // Note: We don't track last reported time in this implementation
      // This could be added to tenant config if needed
    }
  }
}

// ============================================
// CONVENIENCE FUNCTIONS
// ============================================

/**
 * Report metrics for a tenant (convenience function)
 */
export async function reportMetrics(tenantId: string): Promise<void> {
  return MetricsReporterService.reportMetrics(tenantId)
}

/**
 * Calculate usage metrics for a tenant (convenience function)
 */
export async function calculateUsage(tenantId: string): Promise<UsageMetrics> {
  return MetricsReporterService.calculateUsage(tenantId)
}

/**
 * Calculate aggregated usage metrics across all tenants (convenience function)
 */
export async function calculateAggregatedUsage(): Promise<UsageMetrics> {
  return MetricsReporterService.calculateAggregatedUsage()
}

/**
 * Schedule metrics reporting for a tenant (convenience function)
 */
export function scheduleMetricsReporting(
  tenantId: string,
  config?: Partial<MetricsReportingConfig>
): void {
  return MetricsReporterService.scheduleReporting(tenantId, config)
}

/**
 * Stop metrics reporting for a tenant (convenience function)
 */
export function stopMetricsReporting(tenantId: string): void {
  return MetricsReporterService.stopReporting(tenantId)
}