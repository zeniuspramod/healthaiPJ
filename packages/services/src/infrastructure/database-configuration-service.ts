import { managementDb } from '@healthai/database'
import { DatabaseEncryptionService, DatabaseConfig, EncryptedData } from './database-encryption-service'
import { Client } from 'pg'

/**
 * Database Configuration Service
 * 
 * Manages isolated database connection details with encryption, testing, and health monitoring.
 * Provides configuration management, export/import, and database provisioning capabilities.
 * 
 * Requirements: 1.4, 2.6, 3.2, 11.4, 17.2, 18.2, 19.2, 20.1
 */

export interface ConnectionTestResult {
    success: boolean
    message: string
    databaseVersion?: string
    latency?: number
    error?: string
}

export interface SchemaValidationResult {
    compatible: boolean
    currentVersion: string
    expectedVersion: string
    migrationRequired: boolean
    message: string
}

export interface DatabaseHealthMetrics {
    status: 'healthy' | 'degraded' | 'unhealthy'
    connectionStatus: boolean
    databaseSizeMB: number
    activeConnections: number
    maxConnections: number
    avgQueryTimeMs: number
    slowQueries: number
    lastBackup?: Date
    warnings: string[]
}

export interface EncryptedConfigExport {
    tenantId: string
    tenantName: string
    exportTimestamp: Date
    encryptedConfig: EncryptedData
    metadata: {
        version: string
        exportedBy?: string
    }
}

export interface DatabaseProvisioningResult {
    success: boolean
    config?: DatabaseConfig
    error?: string
}

export class DatabaseConfigurationService {
    private static readonly EXPECTED_SCHEMA_VERSION = '1.0.0'
    private static readonly CONNECTION_TIMEOUT = 10000 // 10 seconds
    private static readonly HEALTH_CHECK_TIMEOUT = 5000 // 5 seconds

    /**
     * Encrypt a connection string before storing in database
     * Requirements: 1.4, 14.1
     */
    static async encryptConnectionString(config: DatabaseConfig): Promise<EncryptedData> {
        try {
            return DatabaseEncryptionService.encryptConfig(config)
        } catch (error) {
            throw new Error(
                `Failed to encrypt connection string: ${error instanceof Error ? error.message : 'Unknown error'}`
            )
        }
    }

    /**
     * Decrypt a connection string from database storage
     * Requirements: 14.2
     */
    static async decryptConnectionString(encryptedData: EncryptedData): Promise<DatabaseConfig> {
        try {
            return DatabaseEncryptionService.decryptConfig(encryptedData)
        } catch (error) {
            throw new Error(
                `Failed to decrypt connection string: ${error instanceof Error ? error.message : 'Unknown error'}`
            )
        }
    }

    /**
     * Test database connection with provided credentials
     * Requirements: 3.2, 3.3, 3.4
     */
    static async testConnection(config: DatabaseConfig): Promise<ConnectionTestResult> {
        const startTime = Date.now()
        let client: Client | null = null

        try {
            // CRITICAL FIX: For localhost, we must set ssl=false in the config BEFORE building the connection string
            // Otherwise, buildConnectionString will add "sslmode=require" to the URL, which overrides Client ssl options
            const isLocalhost = config.host === 'localhost' || config.host === '127.0.0.1'
            const connectionConfig = isLocalhost ? { ...config, ssl: false } : config

            // Build connection string
            const connectionString = DatabaseEncryptionService.buildConnectionString(connectionConfig)

            // Create client with timeout and SSL configuration
            client = new Client({
                connectionString,
                connectionTimeoutMillis: this.CONNECTION_TIMEOUT,
                ssl: isLocalhost ? false : { rejectUnauthorized: false }
            })

            // Attempt connection
            await client.connect()

            // Get database version
            const versionResult = await client.query('SELECT version()')
            const versionString = versionResult.rows[0]?.version || 'Unknown'

            // Extract PostgreSQL version number
            const versionMatch = versionString.match(/PostgreSQL ([\d.]+)/)
            const databaseVersion = versionMatch ? versionMatch[1] : versionString

            // Test a simple query
            await client.query('SELECT 1')

            // Close connection
            await client.end()
            client = null

            const latency = Date.now() - startTime

            return {
                success: true,
                message: 'Connection successful',
                databaseVersion,
                latency,
            }
        } catch (error) {
            // Try to close connection if still open
            if (client) {
                try {
                    await client.end()
                } catch (endError) {
                    console.error('Failed to close client connection:', endError)
                }
            }

            // Provide specific error messages based on error type
            let errorMessage = 'Connection failed'
            let specificError = ''

            if (error instanceof Error) {
                const errMsg = error.message.toLowerCase()

                if (errMsg.includes('econnrefused') || errMsg.includes('connection refused')) {
                    errorMessage = 'Connection refused'
                    specificError = 'Unable to connect to the database server. Please check the host and port.'
                } else if (errMsg.includes('password authentication failed') || errMsg.includes('authentication')) {
                    errorMessage = 'Authentication failed'
                    specificError = 'Invalid username or password.'
                } else if (errMsg.includes('database') && errMsg.includes('does not exist')) {
                    errorMessage = 'Database not found'
                    specificError = 'The specified database does not exist on the server.'
                } else if (errMsg.includes('timeout') || errMsg.includes('timed out')) {
                    errorMessage = 'Connection timeout'
                    specificError = 'Connection attempt timed out. Please check network connectivity and firewall settings.'
                } else if (errMsg.includes('enotfound') || errMsg.includes('getaddrinfo')) {
                    errorMessage = 'Host not found'
                    specificError = 'Unable to resolve the database host. Please check the hostname.'
                } else {
                    specificError = error.message
                }
            }

            return {
                success: false,
                message: errorMessage,
                error: specificError,
                latency: Date.now() - startTime,
            }
        }
    }

    /**
     * Validate database schema version compatibility
     * Requirements: 19.2, 19.3
     */
    static async validateSchemaVersion(config: DatabaseConfig): Promise<SchemaValidationResult> {
        let client: Client | null = null

        try {
            const connectionString = DatabaseEncryptionService.buildConnectionString(config)
            client = new Client({
                connectionString,
                connectionTimeoutMillis: this.CONNECTION_TIMEOUT,
            })

            await client.connect()

            // Try to get schema version from a version table
            // This assumes a 'schema_version' table exists in the tenant database
            let currentVersion = '0.0.0'

            try {
                const result = await client.query(
                    `SELECT version FROM schema_version ORDER BY applied_at DESC LIMIT 1`
                )

                if (result.rows.length > 0) {
                    currentVersion = result.rows[0].version
                }
            } catch (error) {
                // If schema_version table doesn't exist, assume it's a new database
                currentVersion = '0.0.0'
            }

            await client.end()
            client = null

            // Compare versions
            const currentParts = currentVersion.split('.').map(Number)
            const expectedParts = this.EXPECTED_SCHEMA_VERSION.split('.').map(Number)

            const isCompatible = this.compareVersions(currentParts, expectedParts) === 0
            const isOutdated = this.compareVersions(currentParts, expectedParts) < 0
            const isNewer = this.compareVersions(currentParts, expectedParts) > 0

            let message = ''
            if (isCompatible) {
                message = 'Schema version is compatible'
            } else if (isOutdated) {
                message = 'Schema version is outdated. Migration required.'
            } else if (isNewer) {
                message = 'Schema version is newer than expected. System upgrade may be required.'
            }

            return {
                compatible: isCompatible,
                currentVersion,
                expectedVersion: this.EXPECTED_SCHEMA_VERSION,
                migrationRequired: isOutdated,
                message,
            }
        } catch (error) {
            if (client) {
                try {
                    await client.end()
                } catch (endError) {
                    console.error('Failed to close client connection:', endError)
                }
            }

            return {
                compatible: false,
                currentVersion: 'unknown',
                expectedVersion: this.EXPECTED_SCHEMA_VERSION,
                migrationRequired: false,
                message: `Failed to validate schema version: ${error instanceof Error ? error.message : 'Unknown error'}`,
            }
        }
    }

    /**
     * Compare version numbers
     * Returns: -1 if v1 < v2, 0 if v1 === v2, 1 if v1 > v2
     */
    private static compareVersions(v1: number[], v2: number[]): number {
        for (let i = 0; i < Math.max(v1.length, v2.length); i++) {
            const num1 = v1[i] || 0
            const num2 = v2[i] || 0

            if (num1 < num2) return -1
            if (num1 > num2) return 1
        }
        return 0
    }

    /**
     * Get database health metrics for monitoring
     * Requirements: 20.1, 20.4, 20.5
     */
    static async getHealthMetrics(config: DatabaseConfig): Promise<DatabaseHealthMetrics> {
        let client: Client | null = null
        const warnings: string[] = []

        try {
            // CRITICAL FIX: For localhost, we must set ssl=false in the config BEFORE building the connection string
            // Otherwise, buildConnectionString will add "sslmode=require" to the URL, which overrides Client ssl options
            const isLocalhost = config.host === 'localhost' || config.host === '127.0.0.1'
            const connectionConfig = isLocalhost ? { ...config, ssl: false } : config

            const connectionString = DatabaseEncryptionService.buildConnectionString(connectionConfig)

            client = new Client({
                connectionString,
                connectionTimeoutMillis: this.HEALTH_CHECK_TIMEOUT,
                ssl: isLocalhost ? false : { rejectUnauthorized: false }
            })

            await client.connect()

            // Get database size
            const sizeResult = await client.query(`
        SELECT pg_database_size(current_database()) as size
      `)
            const databaseSizeBytes = parseInt(sizeResult.rows[0]?.size || '0')
            const databaseSizeMB = Math.round(databaseSizeBytes / (1024 * 1024) * 100) / 100

            // Get connection stats
            const connResult = await client.query(`
        SELECT 
          count(*) as active_connections,
          (SELECT setting::int FROM pg_settings WHERE name = 'max_connections') as max_connections
        FROM pg_stat_activity
        WHERE datname = current_database()
      `)
            const activeConnections = parseInt(connResult.rows[0]?.active_connections || '0')
            const maxConnections = parseInt(connResult.rows[0]?.max_connections || '100')

            // Get query performance stats (optional - requires pg_stat_statements extension)
            let avgQueryTimeMs = 0
            let slowQueries = 0
            try {
                const perfResult = await client.query(`
          SELECT 
            COALESCE(AVG(mean_exec_time), 0) as avg_time,
            COUNT(*) FILTER (WHERE mean_exec_time > 1000) as slow_queries
          FROM pg_stat_statements
          WHERE dbid = (SELECT oid FROM pg_database WHERE datname = current_database())
        `)
                avgQueryTimeMs = Math.round(parseFloat(perfResult.rows[0]?.avg_time || '0') * 100) / 100
                slowQueries = parseInt(perfResult.rows[0]?.slow_queries || '0')
            } catch (perfError) {
                // pg_stat_statements extension not installed - skip performance metrics
                console.log('[DatabaseConfigurationService] pg_stat_statements extension not available, skipping performance metrics')
            }

            await client.end()
            client = null

            // Determine health status and warnings
            let status: 'healthy' | 'degraded' | 'unhealthy' = 'healthy'

            // Check connection usage
            const connectionUsagePercent = (activeConnections / maxConnections) * 100
            if (connectionUsagePercent > 90) {
                status = 'unhealthy'
                warnings.push(`Connection usage is critical: ${activeConnections}/${maxConnections} (${Math.round(connectionUsagePercent)}%)`)
            } else if (connectionUsagePercent > 75) {
                status = 'degraded'
                warnings.push(`Connection usage is high: ${activeConnections}/${maxConnections} (${Math.round(connectionUsagePercent)}%)`)
            }

            // Check database size
            if (databaseSizeMB > 10000) { // 10GB
                if (status === 'healthy') status = 'degraded'
                warnings.push(`Database size is large: ${databaseSizeMB} MB`)
            }

            // Check slow queries
            if (slowQueries > 100) {
                if (status === 'healthy') status = 'degraded'
                warnings.push(`High number of slow queries detected: ${slowQueries}`)
            }

            // Check average query time
            if (avgQueryTimeMs > 500) {
                if (status === 'healthy') status = 'degraded'
                warnings.push(`Average query time is high: ${avgQueryTimeMs} ms`)
            }

            return {
                status,
                connectionStatus: true,
                databaseSizeMB,
                activeConnections,
                maxConnections,
                avgQueryTimeMs,
                slowQueries,
                warnings,
            }
        } catch (error) {
            if (client) {
                try {
                    await client.end()
                } catch (endError) {
                    console.error('Failed to close client connection:', endError)
                }
            }

            // Return unhealthy status if we can't connect
            return {
                status: 'unhealthy',
                connectionStatus: false,
                databaseSizeMB: 0,
                activeConnections: 0,
                maxConnections: 0,
                avgQueryTimeMs: 0,
                slowQueries: 0,
                warnings: [`Failed to retrieve health metrics: ${error instanceof Error ? error.message : 'Unknown error'}`],
            }
        }
    }

    /**
     * Save database configuration for a tenant
     * Requirements: 1.4, 1.5, 15.1
     */
    static async saveConfiguration(
        tenantId: string,
        config: DatabaseConfig,
        changedBy: string
    ): Promise<void> {
        try {
            // Encrypt the configuration
            const encryptedData = await this.encryptConnectionString(config)
            const serialized = DatabaseEncryptionService.serialize(encryptedData)

            // Update tenant record with encrypted connection details
            await managementDb.tenant.update({
                where: { id: tenantId },
                data: {
                    databaseHost: config.host,
                    databasePort: config.port,
                    databaseName: config.database,
                    databaseUsername: config.username,
                    databasePassword: serialized, // Store encrypted password
                    databaseSSL: config.ssl ?? true,
                    dedicatedDatabaseUrl: serialized, // Store full encrypted connection string
                },
            })

            // Create audit log entry
            await managementDb.databaseConfigHistory.create({
                data: {
                    tenantId,
                    changedBy,
                    action: 'updated',
                    changes: {
                        host: config.host,
                        port: config.port,
                        database: config.database,
                        username: config.username,
                        ssl: config.ssl,
                        // Note: password is NOT logged
                    },
                    metadata: {
                        timestamp: new Date().toISOString(),
                    },
                },
            })
        } catch (error) {
            throw new Error(
                `Failed to save database configuration: ${error instanceof Error ? error.message : 'Unknown error'}`
            )
        }
    }

    /**
     * Get database configuration for a tenant
     * Requirements: 2.2, 14.2
     */
    static async getConfiguration(tenantId: string): Promise<DatabaseConfig | null> {
        try {
            const tenant = await managementDb.tenant.findUnique({
                where: { id: tenantId },
                select: {
                    databaseHost: true,
                    databasePort: true,
                    databaseName: true,
                    databaseUsername: true,
                    databasePassword: true,
                    databaseSSL: true,
                    dedicatedDatabaseUrl: true,
                },
            })

            if (!tenant) {
                throw new Error('Tenant not found')
            }

            // If no database configuration exists, return null
            if (!tenant.dedicatedDatabaseUrl && !tenant.databaseHost) {
                return null
            }

            // Try to decrypt from dedicatedDatabaseUrl first
            if (tenant.dedicatedDatabaseUrl) {
                try {
                    const encryptedData = DatabaseEncryptionService.deserialize(tenant.dedicatedDatabaseUrl)
                    return await this.decryptConnectionString(encryptedData)
                } catch (error) {
                    console.error('Failed to decrypt dedicatedDatabaseUrl, falling back to individual fields')
                }
            }

            // Fall back to individual fields
            if (tenant.databaseHost && tenant.databasePort && tenant.databaseName && tenant.databaseUsername) {
                // Decrypt password if available
                let password = ''
                if (tenant.databasePassword) {
                    try {
                        const encryptedData = DatabaseEncryptionService.deserialize(tenant.databasePassword)
                        const decryptedConfig = await this.decryptConnectionString(encryptedData)
                        password = decryptedConfig.password
                    } catch (error) {
                        console.error('Failed to decrypt password')
                    }
                }

                return {
                    host: tenant.databaseHost,
                    port: tenant.databasePort,
                    database: tenant.databaseName,
                    username: tenant.databaseUsername,
                    password,
                    ssl: tenant.databaseSSL ?? true,
                }
            }

            return null
        } catch (error) {
            throw new Error(
                `Failed to get database configuration: ${error instanceof Error ? error.message : 'Unknown error'}`
            )
        }
    }

    /**
     * Export database configuration with encryption
     * Requirements: 17.2, 17.3, 17.4, 17.5
     */
    static async exportConfiguration(
        tenantId: string,
        exportedBy: string
    ): Promise<EncryptedConfigExport> {
        try {
            const tenant = await managementDb.tenant.findUnique({
                where: { id: tenantId },
                select: {
                    name: true,
                    dedicatedDatabaseUrl: true,
                },
            })

            if (!tenant) {
                throw new Error('Tenant not found')
            }

            if (!tenant.dedicatedDatabaseUrl) {
                throw new Error('No database configuration found for tenant')
            }

            // Get encrypted configuration
            const encryptedData = DatabaseEncryptionService.deserialize(tenant.dedicatedDatabaseUrl)

            // Create audit log entry
            await managementDb.databaseConfigHistory.create({
                data: {
                    tenantId,
                    changedBy: exportedBy,
                    action: 'exported',
                    metadata: {
                        timestamp: new Date().toISOString(),
                    },
                },
            })

            return {
                tenantId,
                tenantName: tenant.name,
                exportTimestamp: new Date(),
                encryptedConfig: encryptedData,
                metadata: {
                    version: this.EXPECTED_SCHEMA_VERSION,
                    exportedBy,
                },
            }
        } catch (error) {
            throw new Error(
                `Failed to export configuration: ${error instanceof Error ? error.message : 'Unknown error'}`
            )
        }
    }

    /**
     * Import database configuration from backup
     * Requirements: 18.2, 18.3, 18.4, 18.5
     */
    static async importConfiguration(
        tenantId: string,
        exportData: EncryptedConfigExport,
        importedBy: string
    ): Promise<void> {
        try {
            // Validate export data format
            if (!exportData.encryptedConfig || !exportData.tenantId) {
                throw new Error('Invalid export data format')
            }

            // Decrypt configuration to validate it
            const config = await this.decryptConnectionString(exportData.encryptedConfig)

            // Test the connection before saving
            const testResult = await this.testConnection(config)
            if (!testResult.success) {
                throw new Error(`Connection test failed: ${testResult.error || testResult.message}`)
            }

            // Save the configuration
            await this.saveConfiguration(tenantId, config, importedBy)

            // Create audit log entry for import
            await managementDb.databaseConfigHistory.create({
                data: {
                    tenantId,
                    changedBy: importedBy,
                    action: 'imported',
                    metadata: {
                        timestamp: new Date().toISOString(),
                        sourceTenantId: exportData.tenantId,
                        exportTimestamp: exportData.exportTimestamp,
                    },
                },
            })
        } catch (error) {
            throw new Error(
                `Failed to import configuration: ${error instanceof Error ? error.message : 'Unknown error'}`
            )
        }
    }

    /**
     * Provision a new database for a tenant
     * Integrates with DatabaseIsolationService for automated provisioning
     * Requirements: 11.4, 11.5, 11.6
     */
    static async provisionNewDatabase(
        tenantId: string,
        region?: string
    ): Promise<DatabaseProvisioningResult> {
        try {
            // Import DatabaseIsolationService dynamically to avoid circular dependencies
            const { DatabaseIsolationService } = await import('./database-isolation-service')

            // Provision the database using the isolation service
            const dbInstance = await DatabaseIsolationService.provisionDedicatedDatabase(tenantId)

            // Get the tenant to retrieve the connection details
            const tenant = await managementDb.tenant.findUnique({
                where: { id: tenantId },
                select: {
                    dedicatedDatabaseUrl: true,
                },
            })

            if (!tenant?.dedicatedDatabaseUrl) {
                throw new Error('Database provisioned but connection string not found')
            }

            // Decrypt the connection string to return the config
            const encryptedData = DatabaseEncryptionService.deserialize(tenant.dedicatedDatabaseUrl)
            const config = await this.decryptConnectionString(encryptedData)

            return {
                success: true,
                config,
            }
        } catch (error) {
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Unknown error',
            }
        }
    }
}
