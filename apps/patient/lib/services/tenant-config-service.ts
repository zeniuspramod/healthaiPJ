import db from '@/lib/db'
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
    const config = await db.tenantConfig.findUnique({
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
   * Create tenant configuration
   */
  static async createConfig(data: CreateTenantConfigDto): Promise<TenantConfig> {
    // Encrypt sensitive fields before storing
    const encryptedApiKey = this.encryptApiKey(data.superAdminApiKey)
    const encryptedConnectionString = data.databaseConnectionString
      ? this.encryptConnectionString(data.databaseConnectionString)
      : null

    const config = await db.tenantConfig.create({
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

    const config = await db.tenantConfig.update({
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
    await db.tenantConfig.delete({
      where: { tenantId },
    })
  }

  /**
   * Check if tenant configuration exists
   */
  static async configExists(tenantId: string): Promise<boolean> {
    const count = await db.tenantConfig.count({
      where: { tenantId },
    })

    return count > 0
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