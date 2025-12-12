import { PrismaClient } from '@prisma/client'
import { TenantConfigService } from './tenant-config-service'

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface DatabaseConnection {
  client: PrismaClient
  deploymentModel: 'shared' | 'isolated'
  tenantId: string
  requiresTenantFilter: boolean
}

export interface ConnectionPoolConfig {
  maxConnections: number
  minConnections: number
  idleTimeout: number // milliseconds
  connectionTimeout: number // milliseconds
}

// ============================================
// SERVICE CLASS
// ============================================

export class DatabaseConnectionManager {
  private static instance: DatabaseConnectionManager
  private connections: Map<string, DatabaseConnection> = new Map()
  private poolConfig: ConnectionPoolConfig = {
    maxConnections: 10,
    minConnections: 2,
    idleTimeout: 30000, // 30 seconds
    connectionTimeout: 5000, // 5 seconds
  }

  private constructor() {
    // Private constructor for singleton pattern
  }

  /**
   * Get singleton instance
   */
  static getInstance(): DatabaseConnectionManager {
    if (!DatabaseConnectionManager.instance) {
      DatabaseConnectionManager.instance = new DatabaseConnectionManager()
    }
    return DatabaseConnectionManager.instance
  }

  /**
   * Get database connection for a tenant
   * Returns cached connection if available, otherwise creates new connection
   */
  async getConnection(tenantId: string): Promise<DatabaseConnection> {
    // Check if connection already exists in cache
    const cachedConnection = this.connections.get(tenantId)
    if (cachedConnection) {
      return cachedConnection
    }

    // Get tenant configuration
    const config = await TenantConfigService.getConfig(tenantId)
    if (!config) {
      throw new Error(`Tenant configuration not found for tenant: ${tenantId}`)
    }

    // Create connection based on deployment model
    let connection: DatabaseConnection

    if (config.deploymentModel === 'isolated') {
      // Use isolated database connection
      if (!config.databaseConnectionString) {
        throw new Error(
          `Database connection string not found for isolated tenant: ${tenantId}`
        )
      }

      const client = new PrismaClient({
        datasources: {
          db: {
            url: config.databaseConnectionString,
          },
        },
        log:
          process.env.NODE_ENV === 'development'
            ? ['query', 'error', 'warn']
            : ['error'],
      })

      connection = {
        client,
        deploymentModel: 'isolated',
        tenantId,
        requiresTenantFilter: false, // No tenant filtering needed in isolated DB
      }
    } else {
      // Use shared database connection
      const client = new PrismaClient({
        datasources: {
          db: {
            url: process.env.DATABASE_URL,
          },
        },
        log:
          process.env.NODE_ENV === 'development'
            ? ['query', 'error', 'warn']
            : ['error'],
      })

      connection = {
        client,
        deploymentModel: 'shared',
        tenantId,
        requiresTenantFilter: true, // Must filter by tenant ID
      }
    }

    // Cache the connection
    this.connections.set(tenantId, connection)

    return connection
  }

  /**
   * Get database connection from environment variable
   * Uses TENANT_ID from environment to determine which connection to use
   */
  async getConnectionFromEnv(): Promise<DatabaseConnection> {
    const tenantId = process.env.TENANT_ID

    if (!tenantId) {
      throw new Error('TENANT_ID environment variable is not set')
    }

    return this.getConnection(tenantId)
  }

  /**
   * Get database client for a tenant
   * Convenience method that returns just the Prisma client
   */
  async getClient(tenantId: string): Promise<PrismaClient> {
    const connection = await this.getConnection(tenantId)
    return connection.client
  }

  /**
   * Get database client from environment variable
   */
  async getClientFromEnv(): Promise<PrismaClient> {
    const connection = await this.getConnectionFromEnv()
    return connection.client
  }

  /**
   * Check if tenant requires tenant ID filtering
   * Returns true for shared deployments, false for isolated
   */
  async requiresTenantFilter(tenantId: string): Promise<boolean> {
    const connection = await this.getConnection(tenantId)
    return connection.requiresTenantFilter
  }

  /**
   * Close connection for a tenant
   * Removes from cache and disconnects Prisma client
   */
  async closeConnection(tenantId: string): Promise<void> {
    const connection = this.connections.get(tenantId)

    if (connection) {
      await connection.client.$disconnect()
      this.connections.delete(tenantId)
    }
  }

  /**
   * Close all connections
   * Useful for graceful shutdown
   */
  async closeAllConnections(): Promise<void> {
    const disconnectPromises = Array.from(this.connections.values()).map(
      (connection) => connection.client.$disconnect()
    )

    await Promise.all(disconnectPromises)
    this.connections.clear()
  }

  /**
   * Test database connection for a tenant
   * Executes a simple query to verify connectivity
   */
  async testConnection(tenantId: string): Promise<{
    success: boolean
    latency?: number
    error?: string
  }> {
    const startTime = Date.now()

    try {
      const connection = await this.getConnection(tenantId)
      
      // Execute a simple query to test connection
      await connection.client.$queryRaw`SELECT 1`

      const latency = Date.now() - startTime

      return {
        success: true,
        latency,
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  }

  /**
   * Get connection statistics
   * Returns information about cached connections
   */
  getConnectionStats(): {
    totalConnections: number
    sharedConnections: number
    isolatedConnections: number
    tenants: string[]
  } {
    const connections = Array.from(this.connections.values())

    return {
      totalConnections: connections.length,
      sharedConnections: connections.filter(
        (c) => c.deploymentModel === 'shared'
      ).length,
      isolatedConnections: connections.filter(
        (c) => c.deploymentModel === 'isolated'
      ).length,
      tenants: Array.from(this.connections.keys()),
    }
  }

  /**
   * Refresh connection for a tenant
   * Closes existing connection and creates a new one
   * Useful when tenant configuration changes
   */
  async refreshConnection(tenantId: string): Promise<DatabaseConnection> {
    await this.closeConnection(tenantId)
    return this.getConnection(tenantId)
  }

  /**
   * Update pool configuration
   */
  updatePoolConfig(config: Partial<ConnectionPoolConfig>): void {
    this.poolConfig = {
      ...this.poolConfig,
      ...config,
    }
  }

  /**
   * Get pool configuration
   */
  getPoolConfig(): ConnectionPoolConfig {
    return { ...this.poolConfig }
  }
}

// ============================================
// SINGLETON INSTANCE EXPORT
// ============================================

export const dbConnectionManager = DatabaseConnectionManager.getInstance()
