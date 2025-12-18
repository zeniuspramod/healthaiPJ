import { getDbClient } from '@/lib/db'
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
  // In-memory cache for configs fetched from API (matches Tenant Portal auth.ts logic)
  private static configCache = new Map<string, { config: TenantConfig; expires: number }>()
  private static CACHE_TTL = 5 * 60 * 1000 // 5 minutes

  /**
   * Get tenant configuration by tenant ID
   */
  static async getConfig(tenantId: string): Promise<TenantConfig | null> {
    // 1. Check in-memory cache first (for API-fetched configs)
    const cached = this.configCache.get(tenantId)
    if (cached && cached.expires > Date.now()) {
      return cached.config
    }

    // 2. Check local database
    const db = await getDbClient(tenantId)
    const config = await db.tenantConfig.findUnique({
      where: { tenantId },
    })

    if (config) {
      return {
        ...config,
        superAdminApiKey: this.decryptApiKey(config.superAdminApiKey),
        databaseConnectionString: config.databaseConnectionString
          ? this.decryptConnectionString(config.databaseConnectionString)
          : null,
      } as TenantConfig
    }

    // 3. Fallback: Fetch from Super Admin API
    try {
      console.log(`[TenantConfigService] Local config not found for ${tenantId}, fetching from Super Admin API...`)
      const superAdminBase = process.env.SUPER_ADMIN_API_BASE_URL || 'http://localhost:3000'
      const baseUrl = superAdminBase.replace(/\/$/, '').replace(/\/api$/, '')

      const response = await fetch(`${baseUrl}/api/tenants/${tenantId}/config`, {
        headers: {
          'Authorization': `Bearer ${process.env.SUPER_ADMIN_API_KEY || ''}`,
          'Content-Type': 'application/json'
        },
        cache: 'no-store'
      })

      if (response.ok) {
        const data = await response.json()
        console.log(`[TenantConfigService] Fetched config for ${tenantId}`)

        // Map API response to TenantConfig structure
        const mappedConfig: TenantConfig = {
          id: tenantId,
          tenantId: data.tenantId,
          tenantName: data.tenantName,
          deploymentModel: data.deploymentModel,
          databaseConnectionString: data.databaseUrl || null,
          superAdminApiUrl: baseUrl,
          superAdminApiKey: '',
          timezone: 'UTC',
          workingHoursStart: '09:00',
          workingHoursEnd: '17:00',
          appointmentDuration: 30,
          cachedLicenses: null,
          cachedIntegrations: null,
          lastLicenseSync: null,
          lastIntegrationSync: null,
          createdAt: new Date(),
          updatedAt: new Date()
        }

        // Cache the result
        this.configCache.set(tenantId, {
          config: mappedConfig,
          expires: Date.now() + this.CACHE_TTL
        })

        return mappedConfig
      } else {
        console.error(`[TenantConfigService] Failed to fetch config from Super Admin API: ${response.status}`)
      }
    } catch (error) {
      console.error(`[TenantConfigService] Error fetching from Super Admin API:`, error)
    }

    return null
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

    const db = await getDbClient(data.tenantId)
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

    const db = await getDbClient(tenantId)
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
    const db = await getDbClient(tenantId)
    await db.tenantConfig.delete({
      where: { tenantId },
    })
  }

  /**
   * Check if tenant configuration exists
   */
  static async configExists(tenantId: string): Promise<boolean> {
    const db = await getDbClient(tenantId)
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