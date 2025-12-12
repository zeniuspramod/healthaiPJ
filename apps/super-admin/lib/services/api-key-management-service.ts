/**
 * API Key Management Service
 * 
 * Provides comprehensive API key management for both Super Admin Portal API keys
 * and Tenant Portal API keys with generation, validation, usage tracking, and rotation.
 */

import { PrismaClient } from '@healthai/database'
import * as crypto from 'crypto'
import * as bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

export interface APIKeyResult {
  keyId: string
  key: string // Only returned once during generation
  hashedKey: string // Stored in database
  label?: string
  createdAt: Date
  expiresAt?: Date
}

export interface APIKey {
  id: string
  label?: string
  hashedKey: string
  createdAt: Date
  lastUsedAt?: Date
  expiresAt?: Date
  isActive: boolean
  usageCount: number
}

export interface APIKeyUsageStats {
  totalRequests: number
  requestsLast30Days: number
  lastUsedAt?: Date
  averageRequestsPerDay: number
}

export interface TenantAPIKeyInfo {
  id: string
  label?: string
  createdAt?: Date
  lastUsedAt?: Date
  usageCount: number
}

export class APIKeyManagementService {
  /**
   * Generate a cryptographically secure API key
   */
  private generateSecureKey(): string {
    // Generate 32 random bytes and convert to hex (64 characters)
    return crypto.randomBytes(32).toString('hex')
  }

  /**
   * Hash an API key using bcrypt with cost factor 12
   */
  private async hashKey(key: string): Promise<string> {
    return bcrypt.hash(key, 12)
  }

  /**
   * Validate an API key against its hash
   */
  private async validateKeyHash(key: string, hashedKey: string): Promise<boolean> {
    return bcrypt.compare(key, hashedKey)
  }

  // Super Admin Portal API Keys

  /**
   * Generate a new Super Admin Portal API key
   */
  async generateSuperAdminAPIKey(createdBy: string, label?: string): Promise<APIKeyResult> {
    const key = this.generateSecureKey()
    const hashedKey = await this.hashKey(key)

    const apiKey = await prisma.superAdminAPIKey.create({
      data: {
        label,
        hashedKey,
        createdBy,
        isActive: true,
        usageCount: 0,
      },
    })

    return {
      keyId: apiKey.id,
      key,
      hashedKey,
      label: apiKey.label || undefined,
      createdAt: apiKey.createdAt,
      expiresAt: apiKey.expiresAt || undefined,
    }
  }

  /**
   * List all Super Admin Portal API keys
   */
  async listSuperAdminAPIKeys(): Promise<APIKey[]> {
    const apiKeys = await prisma.superAdminAPIKey.findMany({
      where: {
        isActive: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    })

    return apiKeys.map(key => ({
      id: key.id,
      label: key.label || undefined,
      hashedKey: key.hashedKey,
      createdAt: key.createdAt,
      lastUsedAt: key.lastUsedAt || undefined,
      expiresAt: key.expiresAt || undefined,
      isActive: key.isActive,
      usageCount: key.usageCount,
    }))
  }

  /**
   * Revoke a Super Admin Portal API key
   */
  async revokeSuperAdminAPIKey(keyId: string): Promise<void> {
    await prisma.superAdminAPIKey.update({
      where: { id: keyId },
      data: {
        isActive: false,
      },
    })
  }

  /**
   * Validate a Super Admin Portal API key
   */
  async validateSuperAdminAPIKey(key: string): Promise<boolean> {
    const apiKeys = await prisma.superAdminAPIKey.findMany({
      where: {
        isActive: true,
      },
    })

    for (const apiKey of apiKeys) {
      if (await this.validateKeyHash(key, apiKey.hashedKey)) {
        // Update last used timestamp and usage count
        await this.recordAPIKeyUsage(apiKey.id)
        return true
      }
    }

    return false
  }

  // Tenant Portal API Keys

  /**
   * Generate a new Tenant Portal API key
   */
  async generateTenantAPIKey(tenantId: string, label?: string): Promise<APIKeyResult> {
    const key = this.generateSecureKey()
    const hashedKey = await this.hashKey(key)

    const tenant = await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        tenantApiKeyHash: hashedKey,
        tenantApiKeyLabel: label,
        tenantApiKeyCreatedAt: new Date(),
        tenantApiKeyLastUsedAt: null,
      },
    })

    return {
      keyId: tenantId, // Use tenant ID as key ID for tenant keys
      key,
      hashedKey,
      label,
      createdAt: tenant.tenantApiKeyCreatedAt!,
    }
  }

  /**
   * Get Tenant Portal API key information
   */
  async getTenantAPIKey(tenantId: string): Promise<TenantAPIKeyInfo | null> {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        id: true,
        tenantApiKeyHash: true,
        tenantApiKeyLabel: true,
        tenantApiKeyCreatedAt: true,
        tenantApiKeyLastUsedAt: true,
      },
    })

    if (!tenant || !tenant.tenantApiKeyHash) {
      return null
    }

    // Get usage count from usage logs (we'll implement this when we have the logs)
    const usageCount = 0 // TODO: Implement usage count from logs

    return {
      id: tenant.id,
      label: tenant.tenantApiKeyLabel || undefined,
      createdAt: tenant.tenantApiKeyCreatedAt || undefined,
      lastUsedAt: tenant.tenantApiKeyLastUsedAt || undefined,
      usageCount,
    }
  }

  /**
   * Regenerate a Tenant Portal API key with grace period
   */
  async regenerateTenantAPIKey(tenantId: string, label?: string, gracePeriodHours: number = 24): Promise<APIKeyResult> {
    // Store the old key hash temporarily for grace period
    const currentTenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      select: {
        tenantApiKeyHash: true,
        tenantApiKeyLabel: true,
      },
    })

    // Generate new key
    const newKeyResult = await this.generateTenantAPIKey(tenantId, label)

    // In a production system, you would store the old key with an expiration
    // For now, we immediately replace it, but the structure supports grace periods
    // TODO: Implement grace period storage in a separate table if needed

    return newKeyResult
  }

  /**
   * Revoke a Tenant Portal API key
   */
  async revokeTenantAPIKey(tenantId: string): Promise<void> {
    await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        tenantApiKeyHash: null,
        tenantApiKeyLabel: null,
        tenantApiKeyCreatedAt: null,
        tenantApiKeyLastUsedAt: null,
      },
    })
  }

  /**
   * Validate a Tenant Portal API key
   */
  async validateTenantAPIKey(tenantId: string, key: string): Promise<boolean> {
    const tenant = await prisma.tenant.findUnique({
      where: {
        id: tenantId,
        // Allow active, trial, and other non-suspended statuses
        status: {
          not: 'suspended',
        },
      },
      select: {
        tenantApiKeyHash: true,
      },
    })

    if (!tenant || !tenant.tenantApiKeyHash) {
      return false
    }

    const isValid = await this.validateKeyHash(key, tenant.tenantApiKeyHash)

    if (isValid) {
      // Update last used timestamp
      await prisma.tenant.update({
        where: { id: tenantId },
        data: {
          tenantApiKeyLastUsedAt: new Date(),
        },
      })
    }

    return isValid
  }

  /**
   * Validate any tenant API key (without specifying tenant ID)
   */
  async validateAnyTenantAPIKey(key: string): Promise<{ tenantId: string; keyInfo: TenantAPIKeyInfo } | null> {
    return this.findTenantByAPIKey(key)
  }

  // Usage Tracking

  /**
   * Record API key usage (for Super Admin API keys)
   */
  async recordAPIKeyUsage(
    keyId: string,
    endpoint?: string,
    method?: string,
    statusCode?: number,
    ipAddress?: string,
    userAgent?: string
  ): Promise<void> {
    // Update the API key's last used timestamp and usage count
    await prisma.superAdminAPIKey.update({
      where: { id: keyId },
      data: {
        lastUsedAt: new Date(),
        usageCount: {
          increment: 1,
        },
      },
    })

    // Create usage log entry if endpoint details are provided
    if (endpoint && method && statusCode !== undefined) {
      await prisma.aPIKeyUsageLog.create({
        data: {
          apiKeyId: keyId,
          endpoint,
          method,
          statusCode,
          ipAddress,
          userAgent,
        },
      })
    }
  }

  /**
   * Get API key usage statistics
   */
  async getAPIKeyUsageStats(keyId: string): Promise<APIKeyUsageStats> {
    const apiKey = await prisma.superAdminAPIKey.findUnique({
      where: { id: keyId },
      include: {
        usageLogs: {
          where: {
            timestamp: {
              gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
            },
          },
        },
      },
    })

    if (!apiKey) {
      return {
        totalRequests: 0,
        requestsLast30Days: 0,
        averageRequestsPerDay: 0,
      }
    }

    const requestsLast30Days = apiKey.usageLogs.length
    const averageRequestsPerDay = requestsLast30Days / 30

    return {
      totalRequests: apiKey.usageCount,
      requestsLast30Days,
      lastUsedAt: apiKey.lastUsedAt || undefined,
      averageRequestsPerDay: Math.round(averageRequestsPerDay * 100) / 100,
    }
  }

  /**
   * Get detailed usage statistics for a time period
   */
  async getDetailedUsageStats(keyId: string, days: number = 30): Promise<{
    totalRequests: number
    requestsInPeriod: number
    averageRequestsPerDay: number
    lastUsedAt?: Date
    topEndpoints: Array<{ endpoint: string; count: number }>
    statusCodeDistribution: Array<{ statusCode: number; count: number }>
    dailyUsage: Array<{ date: string; count: number }>
  }> {
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000)

    const apiKey = await prisma.superAdminAPIKey.findUnique({
      where: { id: keyId },
      include: {
        usageLogs: {
          where: {
            timestamp: { gte: startDate },
          },
          orderBy: { timestamp: 'desc' },
        },
      },
    })

    if (!apiKey) {
      return {
        totalRequests: 0,
        requestsInPeriod: 0,
        averageRequestsPerDay: 0,
        topEndpoints: [],
        statusCodeDistribution: [],
        dailyUsage: [],
      }
    }

    const requestsInPeriod = apiKey.usageLogs.length
    const averageRequestsPerDay = requestsInPeriod / days

    // Calculate top endpoints
    const endpointCounts = apiKey.usageLogs.reduce((acc, log) => {
      acc[log.endpoint] = (acc[log.endpoint] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    const topEndpoints = Object.entries(endpointCounts)
      .map(([endpoint, count]) => ({ endpoint, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10)

    // Calculate status code distribution
    const statusCounts = apiKey.usageLogs.reduce((acc, log) => {
      acc[log.statusCode] = (acc[log.statusCode] || 0) + 1
      return acc
    }, {} as Record<number, number>)

    const statusCodeDistribution = Object.entries(statusCounts)
      .map(([statusCode, count]) => ({ statusCode: parseInt(statusCode), count }))
      .sort((a, b) => a.statusCode - b.statusCode)

    // Calculate daily usage
    const dailyCounts = apiKey.usageLogs.reduce((acc, log) => {
      const date = log.timestamp.toISOString().split('T')[0]
      acc[date] = (acc[date] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    const dailyUsage = Object.entries(dailyCounts)
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date))

    return {
      totalRequests: apiKey.usageCount,
      requestsInPeriod,
      averageRequestsPerDay: Math.round(averageRequestsPerDay * 100) / 100,
      lastUsedAt: apiKey.lastUsedAt || undefined,
      topEndpoints,
      statusCodeDistribution,
      dailyUsage,
    }
  }

  /**
   * Get usage statistics for all active Super Admin API keys
   */
  async getAllAPIKeyUsageStats(): Promise<Array<APIKey & { stats: APIKeyUsageStats }>> {
    const apiKeys = await this.listSuperAdminAPIKeys()

    const keysWithStats = await Promise.all(
      apiKeys.map(async (key) => {
        const stats = await this.getAPIKeyUsageStats(key.id)
        return { ...key, stats }
      })
    )

    return keysWithStats
  }

  /**
   * Record usage for tenant API key (simplified tracking)
   */
  async recordTenantAPIKeyUsage(tenantId: string): Promise<void> {
    await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        tenantApiKeyLastUsedAt: new Date(),
      },
    })
  }

  // Label Management

  /**
   * Update API key label
   */
  async updateAPIKeyLabel(keyId: string, label: string): Promise<void> {
    await prisma.superAdminAPIKey.update({
      where: { id: keyId },
      data: { label },
    })
  }

  /**
   * Update Tenant API key label
   */
  async updateTenantAPIKeyLabel(tenantId: string, label: string): Promise<void> {
    await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        tenantApiKeyLabel: label,
      },
    })
  }

  // Key Maintenance and Cleanup

  /**
   * Get expired Super Admin API keys
   */
  async getExpiredSuperAdminAPIKeys(): Promise<APIKey[]> {
    const expiredKeys = await prisma.superAdminAPIKey.findMany({
      where: {
        isActive: true,
        expiresAt: {
          lt: new Date(),
        },
      },
    })

    return expiredKeys.map(key => ({
      id: key.id,
      label: key.label || undefined,
      hashedKey: key.hashedKey,
      createdAt: key.createdAt,
      lastUsedAt: key.lastUsedAt || undefined,
      expiresAt: key.expiresAt || undefined,
      isActive: key.isActive,
      usageCount: key.usageCount,
    }))
  }

  /**
   * Automatically revoke expired API keys
   */
  async revokeExpiredAPIKeys(): Promise<number> {
    const result = await prisma.superAdminAPIKey.updateMany({
      where: {
        isActive: true,
        expiresAt: {
          lt: new Date(),
        },
      },
      data: {
        isActive: false,
      },
    })

    return result.count
  }

  /**
   * Get unused API keys (not used in specified days)
   */
  async getUnusedSuperAdminAPIKeys(unusedDays: number = 90): Promise<APIKey[]> {
    const cutoffDate = new Date(Date.now() - unusedDays * 24 * 60 * 60 * 1000)

    const unusedKeys = await prisma.superAdminAPIKey.findMany({
      where: {
        isActive: true,
        OR: [
          { lastUsedAt: null },
          { lastUsedAt: { lt: cutoffDate } },
        ],
      },
    })

    return unusedKeys.map(key => ({
      id: key.id,
      label: key.label || undefined,
      hashedKey: key.hashedKey,
      createdAt: key.createdAt,
      lastUsedAt: key.lastUsedAt || undefined,
      expiresAt: key.expiresAt || undefined,
      isActive: key.isActive,
      usageCount: key.usageCount,
    }))
  }

  // Enhanced validation methods for external use

  /**
   * Find Super Admin API key by key value and return key info
   */
  async findSuperAdminAPIKeyByKey(key: string): Promise<APIKey | null> {
    const apiKeys = await prisma.superAdminAPIKey.findMany({
      where: {
        isActive: true,
      },
    })

    for (const apiKey of apiKeys) {
      if (await this.validateKeyHash(key, apiKey.hashedKey)) {
        return {
          id: apiKey.id,
          label: apiKey.label || undefined,
          hashedKey: apiKey.hashedKey,
          createdAt: apiKey.createdAt,
          lastUsedAt: apiKey.lastUsedAt || undefined,
          expiresAt: apiKey.expiresAt || undefined,
          isActive: apiKey.isActive,
          usageCount: apiKey.usageCount,
        }
      }
    }

    return null
  }

  /**
   * Find tenant by API key and return tenant info
   */
  async findTenantByAPIKey(key: string): Promise<{ tenantId: string; keyInfo: TenantAPIKeyInfo } | null> {
    const tenants = await prisma.tenant.findMany({
      where: {
        // Allow active, trial, and other non-suspended statuses
        status: {
          not: 'suspended',
        },
        tenantApiKeyHash: {
          not: null,
        },
      },
      select: {
        id: true,
        tenantApiKeyHash: true,
        tenantApiKeyLabel: true,
        tenantApiKeyCreatedAt: true,
        tenantApiKeyLastUsedAt: true,
      },
    })

    for (const tenant of tenants) {
      if (tenant.tenantApiKeyHash && await this.validateKeyHash(key, tenant.tenantApiKeyHash)) {
        return {
          tenantId: tenant.id,
          keyInfo: {
            id: tenant.id,
            label: tenant.tenantApiKeyLabel || undefined,
            createdAt: tenant.tenantApiKeyCreatedAt || undefined,
            lastUsedAt: tenant.tenantApiKeyLastUsedAt || undefined,
            usageCount: 0, // TODO: Implement usage count from logs
          },
        }
      }
    }

    return null
  }
}

// Export singleton instance
export const apiKeyManagementService = new APIKeyManagementService()