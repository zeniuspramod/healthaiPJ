/**
 * Tenant Metrics Collector Service
 * 
 * Periodically collects usage metrics from tenant portals and stores them
 * in the Super Admin Database for monitoring and billing purposes.
 */

import { prisma } from '@/lib/db'
import { TenantPortalClient } from '@/lib/api-clients/tenant-portal-client'

export interface CollectionResult {
  tenantId: string
  success: boolean
  error?: string
  metrics?: {
    activeUsers: number
    totalUsers: number
    storageUsedMB: number
    apiCallsToday: number
    lastActivityAt?: string
  }
}

export class TenantMetricsCollector {
  private intervalId: NodeJS.Timeout | null = null
  private isCollecting: boolean = false

  /**
   * Collect metrics from a single tenant
   */
  static async collectMetrics(tenantId: string): Promise<CollectionResult> {
    try {
      // Get tenant with API configuration
      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        select: {
          id: true,
          name: true,
          status: true,
          tenantApiUrl: true,
          tenantApiKey: true,
        },
      })

      if (!tenant) {
        return {
          tenantId,
          success: false,
          error: 'Tenant not found',
        }
      }

      // Skip if tenant is not active
      if (tenant.status !== 'active') {
        return {
          tenantId,
          success: false,
          error: `Tenant status is ${tenant.status}`,
        }
      }

      // Skip if tenant API is not configured
      if (!tenant.tenantApiUrl || !tenant.tenantApiKey) {
        return {
          tenantId,
          success: false,
          error: 'Tenant API not configured',
        }
      }

      // Create API client for this tenant
      const client = new TenantPortalClient(
        tenant.tenantApiUrl,
        tenant.tenantApiKey,
        {
          maxRetries: 3,
          initialRetryDelay: 1000,
        }
      )

      // Fetch metrics from tenant portal
      const metrics = await client.getUsageMetrics(tenantId)

      // Update metrics in database
      await prisma.tenantMetrics.upsert({
        where: { tenantId },
        create: {
          tenantId,
          activeUsers: metrics.activeUsers,
          totalUsers: metrics.totalUsers,
          storageUsedMB: metrics.storageUsedMB,
          apiCallsToday: metrics.apiCallsToday,
          lastActivityAt: metrics.lastActivityAt
            ? new Date(metrics.lastActivityAt)
            : null,
          lastSyncAt: new Date(),
        },
        update: {
          activeUsers: metrics.activeUsers,
          totalUsers: metrics.totalUsers,
          storageUsedMB: metrics.storageUsedMB,
          apiCallsToday: metrics.apiCallsToday,
          lastActivityAt: metrics.lastActivityAt
            ? new Date(metrics.lastActivityAt)
            : undefined,
          lastSyncAt: new Date(),
        },
      })

      return {
        tenantId,
        success: true,
        metrics,
      }
    } catch (error) {
      console.error(`Failed to collect metrics for tenant ${tenantId}:`, error)

      return {
        tenantId,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  }

  /**
   * Collect metrics from all active tenants
   */
  static async collectAllMetrics(): Promise<CollectionResult[]> {
    try {
      // Get all active tenants with API configuration
      const tenants = await prisma.tenant.findMany({
        where: {
          status: 'active',
          tenantApiUrl: { not: null },
          tenantApiKey: { not: null },
        },
        select: {
          id: true,
        },
      })

      console.log(`Collecting metrics from ${tenants.length} tenants...`)

      // Collect metrics from all tenants in parallel
      const results = await Promise.all(
        tenants.map((tenant) => this.collectMetrics(tenant.id))
      )

      // Log summary
      const successCount = results.filter((r) => r.success).length
      const failureCount = results.filter((r) => !r.success).length

      console.log(
        `Metrics collection complete: ${successCount} succeeded, ${failureCount} failed`
      )

      // Log failures
      results
        .filter((r) => !r.success)
        .forEach((r) => {
          console.warn(`Failed to collect metrics for tenant ${r.tenantId}: ${r.error}`)
        })

      return results
    } catch (error) {
      console.error('Failed to collect metrics from all tenants:', error)
      throw error
    }
  }

  /**
   * Schedule periodic metrics collection
   */
  scheduleCollection(intervalMinutes: number = 15): void {
    if (this.intervalId) {
      console.warn('Metrics collection is already scheduled')
      return
    }

    console.log(`Scheduling metrics collection every ${intervalMinutes} minutes`)

    // Run immediately
    this.runCollection()

    // Schedule periodic collection
    this.intervalId = setInterval(
      () => this.runCollection(),
      intervalMinutes * 60 * 1000
    )
  }

  /**
   * Stop scheduled metrics collection
   */
  stopCollection(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId)
      this.intervalId = null
      console.log('Metrics collection stopped')
    }
  }

  /**
   * Run metrics collection (with concurrency control)
   */
  private async runCollection(): Promise<void> {
    if (this.isCollecting) {
      console.warn('Metrics collection already in progress, skipping...')
      return
    }

    this.isCollecting = true

    try {
      await TenantMetricsCollector.collectAllMetrics()
    } catch (error) {
      console.error('Metrics collection failed:', error)
    } finally {
      this.isCollecting = false
    }
  }

  /**
   * Get stale metrics (not updated in last N minutes)
   */
  static async getStaleMetrics(minutesThreshold: number = 30): Promise<
    Array<{
      tenantId: string
      tenantName: string
      lastSyncAt: Date | null
      minutesSinceSync: number | null
    }>
  > {
    const thresholdDate = new Date(Date.now() - minutesThreshold * 60 * 1000)

    const staleMetrics = await prisma.tenant.findMany({
      where: {
        status: 'active',
        OR: [
          {
            metrics: {
              lastSyncAt: {
                lt: thresholdDate,
              },
            },
          },
          {
            metrics: null,
          },
        ],
      },
      select: {
        id: true,
        name: true,
        metrics: {
          select: {
            lastSyncAt: true,
          },
        },
      },
    })

    return staleMetrics.map((tenant) => ({
      tenantId: tenant.id,
      tenantName: tenant.name,
      lastSyncAt: tenant.metrics?.lastSyncAt || null,
      minutesSinceSync: tenant.metrics?.lastSyncAt
        ? Math.floor((Date.now() - tenant.metrics.lastSyncAt.getTime()) / 60000)
        : null,
    }))
  }

  /**
   * Get metrics collection statistics
   */
  static async getCollectionStats(): Promise<{
    totalTenants: number
    tenantsWithMetrics: number
    tenantsWithStaleMetrics: number
    averageActiveUsers: number
    totalStorageUsedMB: number
  }> {
    const totalTenants = await prisma.tenant.count({
      where: { status: 'active' },
    })

    const tenantsWithMetrics = await prisma.tenantMetrics.count()

    const staleMetrics = await this.getStaleMetrics(30)
    const tenantsWithStaleMetrics = staleMetrics.length

    const metricsAggregation = await prisma.tenantMetrics.aggregate({
      _avg: {
        activeUsers: true,
      },
      _sum: {
        storageUsedMB: true,
      },
    })

    return {
      totalTenants,
      tenantsWithMetrics,
      tenantsWithStaleMetrics,
      averageActiveUsers: Math.round(metricsAggregation._avg.activeUsers || 0),
      totalStorageUsedMB: metricsAggregation._sum.storageUsedMB || 0,
    }
  }
}

/**
 * Create and start metrics collector
 */
export function startMetricsCollector(intervalMinutes: number = 15): TenantMetricsCollector {
  const collector = new TenantMetricsCollector()
  collector.scheduleCollection(intervalMinutes)
  return collector
}
