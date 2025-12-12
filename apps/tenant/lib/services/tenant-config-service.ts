import prisma from '@/lib/db'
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
    const config = await prisma.tenantConfig.findUnique({
      where: { tenantId },
    })

    if (!config) {
      return null
    }

    // Decrypt sensitive fields before returning
    return {
      ...config,
      superAdminApiKey: this.decryptApiKey(config.superAdminApiKey),
      databaseConnectionString: config.databaseConnectionString
        ? this.decryptConnectionString(config.databaseConnectionString)
        : null,
    } as TenantConfig
  }

  /**
   * Get tenant configuration from environment variable
   * Falls back to database if TENANT_ID is set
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
    // Encrypt sensitive fields before storing
    const encryptedApiKey = this.encryptApiKey(data.superAdminApiKey)
    const encryptedConnectionString = data.databaseConnectionString
      ? this.encryptConnectionString(data.databaseConnectionString)
      : null

    const config = await prisma.tenantConfig.create({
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
    })

    // Return with decrypted fields
    return {
      ...config,
      superAdminApiKey: data.superAdminApiKey,
      databaseConnectionString: data.databaseConnectionString || null,
    } as TenantConfig
  }

  /**
   * Update tenant configuration
   */
  static async updateConfig(
    tenantId: string,
    data: UpdateTenantConfigDto
  ): Promise<TenantConfig> {
    // Encrypt sensitive fields if provided
    const updateData: any = { ...data }

    if (data.superAdminApiKey) {
      updateData.superAdminApiKey = this.encryptApiKey(data.superAdminApiKey)
    }

    if (data.databaseConnectionString) {
      updateData.databaseConnectionString = this.encryptConnectionString(
        data.databaseConnectionString
      )
    }

    const config = await prisma.tenantConfig.update({
      where: { tenantId },
      data: updateData,
    })

    // Return with decrypted fields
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
    await prisma.tenantConfig.delete({
      where: { tenantId },
    })
  }

  /**
   * Check if tenant configuration exists
   */
  static async configExists(tenantId: string): Promise<boolean> {
    const count = await prisma.tenantConfig.count({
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
    await prisma.tenantConfig.update({
      where: { tenantId },
      data: {
        cachedLicenses: licenses,
        lastLicenseSync: new Date(),
      },
    })
  }

  /**
   * Update cached integrations
   */
  static async updateCachedIntegrations(
    tenantId: string,
    integrations: any
  ): Promise<void> {
    await prisma.tenantConfig.update({
      where: { tenantId },
      data: {
        cachedIntegrations: integrations,
        lastIntegrationSync: new Date(),
      },
    })
  }

  /**
   * Get cached licenses
   */
  static async getCachedLicenses(tenantId: string): Promise<any | null> {
    const config = await prisma.tenantConfig.findUnique({
      where: { tenantId },
      select: { cachedLicenses: true, lastLicenseSync: true },
    })

    if (!config) {
      return null
    }

    // Check if cache is stale (older than 24 hours)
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
   */
  static async getCachedIntegrations(tenantId: string): Promise<any | null> {
    const config = await prisma.tenantConfig.findUnique({
      where: { tenantId },
      select: { cachedIntegrations: true, lastIntegrationSync: true },
    })

    if (!config) {
      return null
    }

    // Check if cache is stale (older than 24 hours)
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

  /**
   * Encrypt API key for storage
   * Uses AES-256-GCM encryption
   */
  private static encryptApiKey(apiKey: string): string {
    const key = this.getEncryptionKey()
    const iv = crypto.randomBytes(16)
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)

    let encrypted = cipher.update(apiKey, 'utf8', 'hex')
    encrypted += cipher.final('hex')

    const authTag = cipher.getAuthTag()

    // Format: iv:authTag:encrypted
    return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`
  }

  /**
   * Decrypt API key from storage
   */
  private static decryptApiKey(encryptedApiKey: string): string {
    const key = this.getEncryptionKey()
    const parts = encryptedApiKey.split(':')

    if (parts.length !== 3) {
      throw new Error('Invalid encrypted API key format')
    }

    const iv = Buffer.from(parts[0], 'hex')
    const authTag = Buffer.from(parts[1], 'hex')
    const encrypted = parts[2]

    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv)
    decipher.setAuthTag(authTag)

    let decrypted = decipher.update(encrypted, 'hex', 'utf8')
    decrypted += decipher.final('utf8')

    return decrypted
  }

  /**
   * Encrypt database connection string for storage
   * Uses AES-256-GCM encryption
   */
  private static encryptConnectionString(connectionString: string): string {
    const key = this.getEncryptionKey()
    const iv = crypto.randomBytes(16)
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv)

    let encrypted = cipher.update(connectionString, 'utf8', 'hex')
    encrypted += cipher.final('hex')

    const authTag = cipher.getAuthTag()

    // Format: iv:authTag:encrypted
    return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`
  }

  /**
   * Decrypt database connection string from storage
   */
  private static decryptConnectionString(
    encryptedConnectionString: string
  ): string {
    const key = this.getEncryptionKey()
    const parts = encryptedConnectionString.split(':')

    if (parts.length !== 3) {
      throw new Error('Invalid encrypted connection string format')
    }

    const iv = Buffer.from(parts[0], 'hex')
    const authTag = Buffer.from(parts[1], 'hex')
    const encrypted = parts[2]

    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv)
    decipher.setAuthTag(authTag)

    let decrypted = decipher.update(encrypted, 'hex', 'utf8')
    decrypted += decipher.final('utf8')

    return decrypted
  }

  /**
   * Get encryption key from environment
   * Derives a 32-byte key from the environment variable
   */
  private static getEncryptionKey(): Buffer {
    const key =
      process.env.ENCRYPTION_KEY || 'default-key-change-in-production'

    // Derive a 32-byte key using SHA-256
    return crypto.createHash('sha256').update(key).digest()
  }
}
