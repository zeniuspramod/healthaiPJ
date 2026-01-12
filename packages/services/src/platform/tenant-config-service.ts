// Migrated from apps/tenant/lib/services/tenant-config-service.ts
import { managementDb, ManagementClient } from '@healthai/database'
import crypto from 'crypto'

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface TenantConfig {
    id: string
    tenantId: string
    tenantName: string
    deploymentModel: 'shared' | 'isolated'
    databaseConnectionString: string | null
    superAdminApiUrl: string
    superAdminApiKey: string
    timezone: string
    workingHoursStart: string
    workingHoursEnd: string
    appointmentDuration: number
    cachedLicenses: any | null
    cachedIntegrations: any | null
    lastLicenseSync: Date | null
    lastIntegrationSync: Date | null
    createdAt: Date
    updatedAt: Date
}

export interface CreateTenantConfigDto {
    tenantId: string
    tenantName: string
    deploymentModel?: 'shared' | 'isolated'
    databaseConnectionString?: string
    superAdminApiUrl: string
    superAdminApiKey: string
    timezone?: string
    workingHoursStart?: string
    workingHoursEnd?: string
    appointmentDuration?: number
}

export interface UpdateTenantConfigDto {
    tenantName?: string
    deploymentModel?: 'shared' | 'isolated'
    databaseConnectionString?: string
    superAdminApiUrl?: string
    superAdminApiKey?: string
    timezone?: string
    workingHoursStart?: string
    workingHoursEnd?: string
    appointmentDuration?: number
    cachedLicenses?: any
    cachedIntegrations?: any
    lastLicenseSync?: Date
    lastIntegrationSync?: Date
}

// ============================================
// SERVICE CLASS
// ============================================

export class TenantConfigService {
    /**
     * Get tenant configuration by tenant ID
     */
    static async getConfig(tenantId: string): Promise<TenantConfig | null> {
        // 1. Try to find config in the default (shared) database
        // @ts-ignore - tenantConfig is in management schema
        const config = await managementDb.tenantConfig.findUnique({
            where: { tenantId },
            select: {
                id: true,
                tenantId: true,
                tenantName: true,
                deploymentModel: true,
                databaseConnectionString: true,
                superAdminApiUrl: true,
                superAdminApiKey: true,
                timezone: true,
                workingHoursStart: true,
                workingHoursEnd: true,
                appointmentDuration: true,
                cachedLicenses: true,
                cachedIntegrations: true,
                lastLicenseSync: true,
                lastIntegrationSync: true,
                createdAt: true,
                updatedAt: true
            }
        })

        if (config) {
            // Decrypt sensitive fields before returning
            return {
                ...config,
                superAdminApiKey: this.decryptApiKey(config.superAdminApiKey),
                databaseConnectionString: config.databaseConnectionString
                    ? this.decryptConnectionString(config.databaseConnectionString)
                    : null,
            } as TenantConfig
        }

        // 2. If not found, check if it's an isolated tenant in the Tenant registry
        try {
            const tenant = await managementDb.tenant.findUnique({
                where: { id: tenantId },
            })

            if (
                tenant &&
                tenant.deploymentModel === 'isolated' &&
                tenant.dedicatedDatabaseUrl
            ) {
                // Decrypt the connection string for the isolated database
                const connectionString = this.decryptConnectionString(tenant.dedicatedDatabaseUrl)

                if (connectionString) {
                    // Connect to the isolated database to fetch the config
                    const isolatedClient = new ManagementClient({
                        datasources: {
                            db: {
                                url: connectionString,
                            },
                        },
                    })

                    try {
                        // @ts-ignore
                        const isolatedConfig = await isolatedClient.tenantConfig.findUnique({
                            where: { tenantId },
                            select: {
                                id: true,
                                tenantId: true,
                                tenantName: true,
                                deploymentModel: true,
                                databaseConnectionString: true,
                                superAdminApiUrl: true,
                                superAdminApiKey: true,
                                timezone: true,
                                workingHoursStart: true,
                                workingHoursEnd: true,
                                appointmentDuration: true,
                                cachedLicenses: true,
                                cachedIntegrations: true,
                                lastLicenseSync: true,
                                lastIntegrationSync: true,
                                createdAt: true,
                                updatedAt: true
                            }
                        })

                        if (isolatedConfig) {
                            return {
                                ...isolatedConfig,
                                superAdminApiKey: this.decryptApiKey(isolatedConfig.superAdminApiKey),
                                databaseConnectionString: isolatedConfig.databaseConnectionString
                                    ? this.decryptConnectionString(isolatedConfig.databaseConnectionString)
                                    : null,
                            } as TenantConfig
                        }
                    } finally {
                        await isolatedClient.$disconnect()
                    }
                }
            }
        } catch (error) {
            console.error('Failed to lookup isolated tenant config:', error)
        }

        return null
    }

    /**
     * Get tenant configuration from environment variable
     */
    static async getConfigFromEnv(): Promise<TenantConfig | null> {
        const tenantId = process.env.TENANT_ID

        if (!tenantId) {
            throw new Error('TENANT_ID environment variable is not set')
        }

        return this.getConfig(tenantId)
    }

    /**
     * Create tenant configuration
     */
    static async createConfig(data: CreateTenantConfigDto): Promise<TenantConfig> {
        const encryptedApiKey = this.encryptApiKey(data.superAdminApiKey)
        const encryptedConnectionString = data.databaseConnectionString
            ? this.encryptConnectionString(data.databaseConnectionString)
            : null

        // @ts-ignore
        const config = await managementDb.tenantConfig.create({
            data: {
                tenantId: data.tenantId,
                tenantName: data.tenantName,
                deploymentModel: data.deploymentModel || 'shared',
                databaseConnectionString: encryptedConnectionString,
                superAdminApiUrl: data.superAdminApiUrl,
                superAdminApiKey: encryptedApiKey,
                timezone: data.timezone || 'UTC',
                workingHoursStart: data.workingHoursStart || '09:00',
                workingHoursEnd: data.workingHoursEnd || '17:00',
                appointmentDuration: data.appointmentDuration || 30,
            },
            select: {
                id: true,
                tenantId: true,
                tenantName: true,
                deploymentModel: true,
                databaseConnectionString: true,
                superAdminApiUrl: true,
                superAdminApiKey: true,
                timezone: true,
                workingHoursStart: true,
                workingHoursEnd: true,
                appointmentDuration: true,
                cachedLicenses: true,
                cachedIntegrations: true,
                lastLicenseSync: true,
                lastIntegrationSync: true,
                createdAt: true,
                updatedAt: true
            }
        })

        const decryptedConfig = {
            ...config,
            superAdminApiKey: data.superAdminApiKey,
            databaseConnectionString: data.databaseConnectionString || null,
        } as TenantConfig

        // 2. Redundancy for isolated deployment
        if (data.deploymentModel === 'isolated' && data.databaseConnectionString) {
            try {
                console.log(`[TenantConfig] Writing redundant config to isolated DB for ${data.tenantId}`)
                const connectionString = data.databaseConnectionString

                const isolatedClient = new ManagementClient({
                    datasources: { db: { url: connectionString } }
                })

                try {
                    // @ts-ignore
                    await isolatedClient.tenantConfig.create({
                        data: {
                            tenantId: data.tenantId,
                            tenantName: data.tenantName,
                            deploymentModel: 'isolated',
                            databaseConnectionString: encryptedConnectionString,
                            superAdminApiUrl: data.superAdminApiUrl,
                            superAdminApiKey: encryptedApiKey,
                            timezone: data.timezone || 'UTC',
                            workingHoursStart: data.workingHoursStart || '09:00',
                            workingHoursEnd: data.workingHoursEnd || '17:00',
                            appointmentDuration: data.appointmentDuration || 30,
                        },
                        select: { id: true } // Minimal select to avoid schema mismatch
                    })
                    console.log(`[TenantConfig] Successfully wrote redundant config to isolated DB`)
                } catch (isolatedError) {
                    console.error(`[TenantConfig] Failed to write redundant config:`, isolatedError)
                } finally {
                    await isolatedClient.$disconnect()
                }
            } catch (connError) {
                console.error(`[TenantConfig] Failed to connect to isolated DB:`, connError)
            }
        }

        return decryptedConfig
    }

    /**
     * Update tenant configuration
     */
    static async updateConfig(
        tenantId: string,
        data: UpdateTenantConfigDto
    ): Promise<TenantConfig> {
        const updateData: any = { ...data }

        if (data.superAdminApiKey) {
            updateData.superAdminApiKey = this.encryptApiKey(data.superAdminApiKey)
        }

        if (data.databaseConnectionString) {
            updateData.databaseConnectionString = this.encryptConnectionString(
                data.databaseConnectionString
            )
        }

        // @ts-ignore
        const config = await managementDb.tenantConfig.update({
            where: { tenantId },
            data: updateData,
            select: {
                id: true,
                tenantId: true,
                tenantName: true,
                deploymentModel: true,
                databaseConnectionString: true,
                superAdminApiUrl: true,
                superAdminApiKey: true,
                timezone: true,
                workingHoursStart: true,
                workingHoursEnd: true,
                appointmentDuration: true,
                cachedLicenses: true,
                cachedIntegrations: true,
                lastLicenseSync: true,
                lastIntegrationSync: true,
                createdAt: true,
                updatedAt: true
            }
        })

        return {
            ...config,
            superAdminApiKey: data.superAdminApiKey
                ? data.superAdminApiKey
                : this.decryptApiKey(config.superAdminApiKey),
            databaseConnectionString: config.databaseConnectionString
                ? data.databaseConnectionString ||
                this.decryptConnectionString(config.databaseConnectionString)
                : null,
        } as TenantConfig
    }

    /**
     * Delete tenant configuration
     */
    static async deleteConfig(tenantId: string): Promise<void> {
        // @ts-ignore
        await managementDb.tenantConfig.delete({
            where: { tenantId },
        })
    }

    /**
     * Check if tenant configuration exists
     */
    static async configExists(tenantId: string): Promise<boolean> {
        // @ts-ignore
        const count = await managementDb.tenantConfig.count({
            where: { tenantId },
        })

        return count > 0
    }

    /**
     * Update cached licenses
     */
    static async updateCachedLicenses(
        tenantId: string,
        licenses: any
    ): Promise<void> {
        // @ts-ignore
        await managementDb.tenantConfig.update({
            where: { tenantId },
            data: {
                cachedLicenses: licenses,
                lastLicenseSync: new Date(),
            },
            select: { id: true }
        })
    }

    /**
     * Update cached integrations
     * @deprecated This method is deprecated. Integration assignments are now fetched directly from the database.
     * This method is kept for backward compatibility but will be removed in a future version.
     */
    static async updateCachedIntegrations(
        tenantId: string,
        integrations: any
    ): Promise<void> {
        console.warn('[DEPRECATED] TenantConfigService.updateCachedIntegrations() is deprecated. Integration assignments are now fetched directly from the database.')
        // @ts-ignore
        await managementDb.tenantConfig.update({
            where: { tenantId },
            data: {
                cachedIntegrations: integrations,
                lastIntegrationSync: new Date(),
            },
            select: { id: true }
        })
    }

    /**
     * Get cached licenses
     */
    static async getCachedLicenses(tenantId: string): Promise<any | null> {
        // @ts-ignore
        const config = await managementDb.tenantConfig.findUnique({
            where: { tenantId },
            select: { cachedLicenses: true, lastLicenseSync: true },
        })

        if (!config) return null

        const cacheAge = config.lastLicenseSync
            ? Date.now() - config.lastLicenseSync.getTime()
            : Infinity
        const maxCacheAge = 24 * 60 * 60 * 1000 // 24 hours

        if (cacheAge > maxCacheAge) {
            console.warn(
                `License cache for tenant ${tenantId} is stale (${Math.floor(cacheAge / 1000 / 60)} minutes old)`
            )
        }

        return config.cachedLicenses
    }

    /**
     * Get cached integrations
     * @deprecated This method is deprecated. Integration assignments are now fetched directly from the database.
     * This method is kept for backward compatibility but will be removed in a future version.
     */
    static async getCachedIntegrations(tenantId: string): Promise<any | null> {
        console.warn('[DEPRECATED] TenantConfigService.getCachedIntegrations() is deprecated. Integration assignments are now fetched directly from the database.')
        // @ts-ignore
        const config = await managementDb.tenantConfig.findUnique({
            where: { tenantId },
            select: { cachedIntegrations: true, lastIntegrationSync: true },
        })

        if (!config) return null

        const cacheAge = config.lastIntegrationSync
            ? Date.now() - config.lastIntegrationSync.getTime()
            : Infinity
        const maxCacheAge = 24 * 60 * 60 * 1000 // 24 hours

        if (cacheAge > maxCacheAge) {
            console.warn(
                `Integration cache for tenant ${tenantId} is stale (${Math.floor(cacheAge / 1000 / 60)} minutes old)`
            )
        }

        return config.cachedIntegrations
    }

    // ============================================
    // ENCRYPTION HELPER METHODS
    // ============================================

    private static encryptApiKey(apiKey: string): string {
        const key = this.getEncryptionKey()
        const iv = crypto.randomBytes(16)
        const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
        let encrypted = cipher.update(apiKey, 'utf8', 'hex')
        encrypted += cipher.final('hex')
        const authTag = cipher.getAuthTag()
        return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`
    }

    private static decryptApiKey(encryptedApiKey: string): string {
        const key = this.getEncryptionKey()
        const parts = encryptedApiKey.split(':')
        if (parts.length !== 3) throw new Error('Invalid encrypted API key format')
        const iv = Buffer.from(parts[0], 'hex')
        const authTag = Buffer.from(parts[1], 'hex')
        const encrypted = parts[2]
        const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv)
        decipher.setAuthTag(authTag)
        let decrypted = decipher.update(encrypted, 'hex', 'utf8')
        decrypted += decipher.final('utf8')
        return decrypted
    }

    private static encryptConnectionString(connectionString: string): string {
        const key = this.getEncryptionKey()
        const iv = crypto.randomBytes(16)
        const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)
        let encrypted = cipher.update(connectionString, 'utf8', 'hex')
        encrypted += cipher.final('hex')
        const authTag = cipher.getAuthTag()
        return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`
    }

    private static decryptConnectionString(encryptedConnectionString: string): string {
        const key = this.getEncryptionKey()
        const parts = encryptedConnectionString.split(':')
        if (parts.length !== 3) throw new Error('Invalid encrypted connection string format')
        const iv = Buffer.from(parts[0], 'hex')
        const authTag = Buffer.from(parts[1], 'hex')
        const encrypted = parts[2]
        const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv)
        decipher.setAuthTag(authTag)
        let decrypted = decipher.update(encrypted, 'hex', 'utf8')
        decrypted += decipher.final('utf8')
        return decrypted
    }

    private static getEncryptionKey(): Buffer {
        const key = process.env.ENCRYPTION_KEY || 'default-key-change-in-production'
        return crypto.createHash('sha256').update(key).digest()
    }
}
