import { ManagementClient } from '@healthai/database'
import { prisma as defaultPrisma } from '@/lib/db'
import { DatabaseEncryptionService } from './database-encryption-service'

/**
 * Email Configuration Service
 * 
 * Provides email provider configuration management with encryption support
 * for Resend API integration and email sending controls.
 * 
 * Requirements: 3.2, 3.6, 6.2
 */

export interface EmailProviderConfig {
  id?: string
  provider: string
  apiKey: string // Plain text (will be encrypted for storage)
  fromEmail: string
  fromName: string
  replyToEmail?: string
  emailSendingEnabled: boolean
  isActive?: boolean
  createdBy?: string
  lastTestedAt?: Date
  lastTestResult?: EmailTestResult
  createdAt?: Date
  updatedAt?: Date
}

export interface EmailTestResult {
  success: boolean
  timestamp: Date
  responseTime?: number
  error?: string
  details?: any
}

export interface EmailSendOptions {
  to: string
  subject: string
  html?: string
  text?: string
  replyTo?: string
}

export interface EmailSendResult {
  success: boolean
  messageId?: string
  error?: string
  details?: any
}

export interface TestConnectionResult {
  success: boolean
  responseTime: number
  error?: string
  details?: any
}

export interface SaveConfigResult {
  success: boolean
  config?: EmailProviderConfig
  status?: ConfigurationStatus
  error?: string
  transactionId?: string
  debugInfo?: DebugInfo
}

export interface ConfigurationStatus {
  configured: boolean
  complete: boolean
  tested: boolean
  sendingEnabled: boolean
  lastTestSuccess?: boolean
  lastTestDate?: Date
  missingFields?: string[]
  errorDetails?: string
}

export interface ValidationResult {
  valid: boolean
  missingFields: string[]
  errors: string[]
}

export interface DebugInfo {
  databaseConnected: boolean
  tableExists: boolean
  recordCount: number
  lastOperation: string
  timestamp: Date
}

export class EmailConfigurationService {
  private prisma: ManagementClient

  constructor(prisma?: ManagementClient) {
    this.prisma = prisma || defaultPrisma
  }

  /**
   * Verify database connection and table existence
   * 
   * @returns True if database is accessible
   */
  async verifyDatabaseConnection(): Promise<boolean> {
    try {
      await this.prisma.$queryRaw`SELECT 1`
      return true
    } catch (error) {
      console.error('Database connection failed:', error)
      return false
    }
  }

  /**
   * Validate configuration completeness
   * 
   * @param config - Email configuration to validate
   * @returns Validation result
   */
  validateConfigurationCompleteness(config: EmailProviderConfig): ValidationResult {
    const missingFields: string[] = []
    const errors: string[] = []

    if (!config.provider) missingFields.push('provider')
    if (!config.apiKey) missingFields.push('apiKey')
    if (!config.fromEmail) missingFields.push('fromEmail')
    if (!config.fromName) missingFields.push('fromName')

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (config.fromEmail && !emailRegex.test(config.fromEmail)) {
      errors.push('Invalid fromEmail format')
    }
    if (config.replyToEmail && !emailRegex.test(config.replyToEmail)) {
      errors.push('Invalid replyToEmail format')
    }

    return {
      valid: missingFields.length === 0 && errors.length === 0,
      missingFields,
      errors
    }
  }

  /**
   * Get debug information about the current state
   * 
   * @param provider - Email provider
   * @returns Debug information
   */
  async getDebugInfo(provider: string = 'resend'): Promise<DebugInfo> {
    try {
      const databaseConnected = await this.verifyDatabaseConnection()

      let recordCount = 0
      let tableExists = true

      try {
        recordCount = await this.prisma.emailProviderConfig.count({
          where: { provider, isActive: true }
        })
      } catch (error) {
        tableExists = false
      }

      return {
        databaseConnected,
        tableExists,
        recordCount,
        lastOperation: 'getDebugInfo',
        timestamp: new Date()
      }
    } catch (error) {
      return {
        databaseConnected: false,
        tableExists: false,
        recordCount: 0,
        lastOperation: 'getDebugInfo_error',
        timestamp: new Date()
      }
    }
  }

  /**
   * Save email provider configuration with encryption and transaction support
   * 
   * @param config - Email provider configuration
   * @param createdBy - ID of the super admin creating the config
   * @returns Save result with detailed information
   */
  async saveEmailConfig(config: EmailProviderConfig, createdBy: string): Promise<SaveConfigResult> {
    const transactionId = `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

    try {
      // Validate configuration before attempting save
      const validation = this.validateConfigurationCompleteness(config)
      if (!validation.valid) {
        return {
          success: false,
          error: `Validation failed: ${validation.missingFields.join(', ')} missing. ${validation.errors.join(', ')}`,
          transactionId,
          debugInfo: await this.getDebugInfo(config.provider)
        }
      }

      // Verify database connection
      const dbConnected = await this.verifyDatabaseConnection()
      if (!dbConnected) {
        return {
          success: false,
          error: 'Database connection failed',
          transactionId,
          debugInfo: await this.getDebugInfo(config.provider)
        }
      }

      // Use transaction for atomic operations
      const result = await this.prisma.$transaction(async (tx) => {
        try {
          // Encrypt the API key
          const encryptedApiKey = DatabaseEncryptionService.encrypt(config.apiKey)
          const serializedEncryptedKey = DatabaseEncryptionService.serialize(encryptedApiKey)

          // Deactivate any existing active configs for this provider
          await tx.emailProviderConfig.updateMany({
            where: {
              provider: config.provider,
              isActive: true,
            },
            data: {
              isActive: false,
            },
          })

          // Create new configuration
          const savedConfig = await tx.emailProviderConfig.create({
            data: {
              provider: config.provider,
              apiKeyEncrypted: serializedEncryptedKey,
              fromEmail: config.fromEmail,
              fromName: config.fromName,
              replyToEmail: config.replyToEmail,
              emailSendingEnabled: config.emailSendingEnabled,
              isActive: true,
              createdBy,
            },
            include: {
              creator: {
                select: {
                  id: true,
                  email: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          })

          return savedConfig
        } catch (txError) {
          console.error(`Transaction ${transactionId} failed:`, txError)
          throw txError
        }
      })

      // Build response configuration without sensitive data
      const responseConfig: EmailProviderConfig = {
        id: result.id,
        provider: result.provider,
        apiKey: '', // Never return the actual API key
        fromEmail: result.fromEmail,
        fromName: result.fromName,
        replyToEmail: result.replyToEmail || undefined,
        emailSendingEnabled: result.emailSendingEnabled,
        isActive: result.isActive,
        createdBy: result.createdBy,
        lastTestedAt: result.lastTestedAt || undefined,
        lastTestResult: (result.lastTestResult as unknown) as EmailTestResult || undefined,
        createdAt: result.createdAt,
        updatedAt: result.updatedAt,
      }

      // Get updated status
      const status = await this.getConfigurationStatus(config.provider)

      console.log(`Transaction ${transactionId} completed successfully`)

      return {
        success: true,
        config: responseConfig,
        status,
        transactionId,
        debugInfo: await this.getDebugInfo(config.provider)
      }

    } catch (error) {
      console.error(`Transaction ${transactionId} failed with error:`, error)

      return {
        success: false,
        error: `Failed to save email configuration: ${error instanceof Error ? error.message : 'Unknown error'}`,
        transactionId,
        debugInfo: await this.getDebugInfo(config.provider)
      }
    }
  }

  /**
   * Legacy method for backward compatibility - returns just the config
   * 
   * @param config - Email provider configuration
   * @param createdBy - ID of the super admin creating the config
   * @returns Saved configuration (without sensitive data)
   */
  async saveEmailConfigLegacy(config: EmailProviderConfig, createdBy: string): Promise<EmailProviderConfig> {
    const result = await this.saveEmailConfig(config, createdBy)
    if (!result.success) {
      throw new Error(result.error || 'Failed to save email configuration')
    }
    return result.config!
  }

  /**
   * Get the active email provider configuration with enhanced error handling
   * 
   * @param provider - Email provider name (default: 'resend')
   * @returns Email configuration (without API key) or null if not found
   */
  async getEmailConfig(provider: string = 'resend'): Promise<EmailProviderConfig | null> {
    try {
      // Verify database connection first
      const dbConnected = await this.verifyDatabaseConnection()
      if (!dbConnected) {
        console.error('Database connection failed in getEmailConfig')
        return null
      }

      const config = await this.prisma.emailProviderConfig.findFirst({
        where: {
          provider,
          isActive: true,
        },
        include: {
          creator: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc',
        },
      })

      if (!config) {
        console.log(`No active email configuration found for provider: ${provider}`)
        return null
      }

      console.log(`Retrieved email configuration for provider: ${provider}, ID: ${config.id}`)

      return {
        id: config.id,
        provider: config.provider,
        apiKey: '', // Never return the actual API key
        fromEmail: config.fromEmail,
        fromName: config.fromName,
        replyToEmail: config.replyToEmail || undefined,
        emailSendingEnabled: config.emailSendingEnabled,
        isActive: config.isActive,
        createdBy: config.createdBy,
        lastTestedAt: config.lastTestedAt || undefined,
        lastTestResult: (config.lastTestResult as unknown) as EmailTestResult || undefined,
        createdAt: config.createdAt,
        updatedAt: config.updatedAt,
      }
    } catch (error) {
      console.error(`Failed to get email configuration for provider ${provider}:`, error)
      return null // Return null instead of throwing to allow graceful degradation
    }
  }

  /**
   * Get decrypted API key for internal use with enhanced error handling
   * 
   * @param provider - Email provider name
   * @returns Decrypted API key or null if not found
   */
  private async getDecryptedApiKey(provider: string = 'resend'): Promise<string | null> {
    try {
      // Verify database connection
      const dbConnected = await this.verifyDatabaseConnection()
      if (!dbConnected) {
        console.error('Database connection failed in getDecryptedApiKey')
        return null
      }

      const config = await this.prisma.emailProviderConfig.findFirst({
        where: {
          provider,
          isActive: true,
        },
        select: {
          id: true,
          apiKeyEncrypted: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      })

      if (!config) {
        console.log(`No active configuration found for provider: ${provider}`)
        return null
      }

      if (!config.apiKeyEncrypted) {
        console.error(`No encrypted API key found for configuration ID: ${config.id}`)
        return null
      }

      try {
        const encryptedData = DatabaseEncryptionService.deserialize(config.apiKeyEncrypted)
        const decryptedKey = DatabaseEncryptionService.decrypt(encryptedData)

        if (!decryptedKey || decryptedKey.length === 0) {
          console.error(`Decrypted API key is empty for configuration ID: ${config.id}`)
          return null
        }

        console.log(`Successfully decrypted API key for provider: ${provider}, config ID: ${config.id}`)
        return decryptedKey
      } catch (decryptError) {
        console.error(`Failed to decrypt API key for configuration ID: ${config.id}:`, decryptError)
        return null
      }
    } catch (error) {
      console.error(`Failed to get decrypted API key for provider ${provider}:`, error)
      return null // Return null instead of throwing to allow graceful degradation
    }
  }

  /**
   * Test email provider connection
   * 
   * @param config - Email configuration to test (optional, uses stored config if not provided)
   * @returns Test connection result
   */
  async testEmailConnection(config?: EmailProviderConfig): Promise<TestConnectionResult> {
    const startTime = Date.now()

    try {
      let apiKey: string
      let testConfig: EmailProviderConfig

      if (config) {
        // Use provided config for testing
        apiKey = config.apiKey
        testConfig = config
      } else {
        // Use stored config
        const storedConfig = await this.getEmailConfig()
        if (!storedConfig) {
          return {
            success: false,
            responseTime: Date.now() - startTime,
            error: 'No email configuration found',
          }
        }

        apiKey = await this.getDecryptedApiKey() || ''
        testConfig = storedConfig
      }

      if (!apiKey) {
        return {
          success: false,
          responseTime: Date.now() - startTime,
          error: 'API key not found',
        }
      }

      // Test connection based on provider
      let result: TestConnectionResult

      if (testConfig.provider === 'resend') {
        result = await this.testResendConnection(apiKey)
      } else {
        result = {
          success: false,
          responseTime: Date.now() - startTime,
          error: `Unsupported email provider: ${testConfig.provider}`,
        }
      }

      // Update test result in database if using stored config
      if (!config && result.success) {
        await this.updateTestResult(testConfig.provider, {
          success: result.success,
          timestamp: new Date(),
          responseTime: result.responseTime,
          error: result.error,
          details: result.details,
        })
      }

      return result
    } catch (error) {
      const result = {
        success: false,
        responseTime: Date.now() - startTime,
        error: error instanceof Error ? error.message : 'Unknown error',
      }

      // Update test result in database if using stored config
      if (!config) {
        try {
          await this.updateTestResult('resend', {
            success: false,
            timestamp: new Date(),
            responseTime: result.responseTime,
            error: result.error,
          })
        } catch (updateError) {
          // Ignore update errors during error handling
        }
      }

      return result
    }
  }

  /**
   * Test Resend API connection
   * 
   * @param apiKey - Resend API key
   * @returns Test result
   */
  private async testResendConnection(apiKey: string): Promise<TestConnectionResult> {
    const startTime = Date.now()

    try {
      // Test Resend API by making a simple API call
      const response = await fetch('https://api.resend.com/domains', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
      })

      const responseTime = Date.now() - startTime

      if (response.ok) {
        const data = await response.json()
        return {
          success: true,
          responseTime,
          details: {
            status: response.status,
            domains: data?.data?.length || 0,
          },
        }
      } else {
        const errorData = await response.json().catch(() => ({}))
        return {
          success: false,
          responseTime,
          error: `API request failed: ${response.status} ${response.statusText}`,
          details: errorData,
        }
      }
    } catch (error) {
      return {
        success: false,
        responseTime: Date.now() - startTime,
        error: error instanceof Error ? error.message : 'Network error',
      }
    }
  }

  /**
   * Send a test email
   * 
   * @param to - Recipient email address
   * @param customSubject - Custom subject (optional)
   * @returns Email send result
   */
  async sendTestEmail(to: string, customSubject?: string): Promise<EmailSendResult> {
    try {
      const config = await this.getEmailConfig()
      if (!config) {
        return {
          success: false,
          error: 'No email configuration found',
        }
      }

      if (!config.emailSendingEnabled) {
        return {
          success: false,
          error: 'Email sending is disabled in configuration',
        }
      }

      const apiKey = await this.getDecryptedApiKey()
      if (!apiKey) {
        return {
          success: false,
          error: 'API key not found',
        }
      }

      const subject = customSubject || 'Test Email from Super Admin Portal'
      const html = `
        <h2>Test Email</h2>
        <p>This is a test email sent from the Super Admin Portal email configuration.</p>
        <p><strong>Configuration Details:</strong></p>
        <ul>
          <li>Provider: ${config.provider}</li>
          <li>From: ${config.fromName} &lt;${config.fromEmail}&gt;</li>
          <li>Sent at: ${new Date().toISOString()}</li>
        </ul>
        <p>If you received this email, your email configuration is working correctly.</p>
      `

      return await this.sendEmail({
        to,
        subject,
        html,
        replyTo: config.replyToEmail,
      })
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  }

  /**
   * Send an email using the configured provider
   * 
   * @param options - Email send options
   * @returns Email send result
   */
  async sendEmail(options: EmailSendOptions): Promise<EmailSendResult> {
    try {
      const config = await this.getEmailConfig()
      if (!config) {
        return {
          success: false,
          error: 'No email configuration found',
        }
      }

      if (!config.emailSendingEnabled) {
        return {
          success: false,
          error: 'Email sending is disabled',
        }
      }

      const apiKey = await this.getDecryptedApiKey()
      if (!apiKey) {
        return {
          success: false,
          error: 'API key not found',
        }
      }

      if (config.provider === 'resend') {
        return await this.sendResendEmail(apiKey, config, options)
      } else {
        return {
          success: false,
          error: `Unsupported email provider: ${config.provider}`,
        }
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }
    }
  }

  /**
   * Send email using Resend API
   * 
   * @param apiKey - Resend API key
   * @param config - Email configuration
   * @param options - Email options
   * @returns Send result
   */
  private async sendResendEmail(
    apiKey: string,
    config: EmailProviderConfig,
    options: EmailSendOptions
  ): Promise<EmailSendResult> {
    try {
      const payload = {
        from: `${config.fromName} <${config.fromEmail}>`,
        to: [options.to],
        subject: options.subject,
        html: options.html,
        text: options.text,
        reply_to: options.replyTo || config.replyToEmail,
      }

      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      })

      if (response.ok) {
        const data = await response.json()
        return {
          success: true,
          messageId: data.id,
          details: data,
        }
      } else {
        const errorData = await response.json().catch(() => ({}))
        return {
          success: false,
          error: `Email send failed: ${response.status} ${response.statusText}`,
          details: errorData,
        }
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error',
      }
    }
  }

  /**
   * Update test result in database
   * 
   * @param provider - Email provider
   * @param result - Test result
   */
  private async updateTestResult(provider: string, result: EmailTestResult): Promise<void> {
    try {
      await this.prisma.emailProviderConfig.updateMany({
        where: {
          provider,
          isActive: true,
        },
        data: {
          lastTestedAt: result.timestamp,
          lastTestResult: result as any,
        },
      })
    } catch (error) {
      // Log error but don't throw - this is not critical
      console.error('Failed to update test result:', error)
    }
  }

  /**
   * Toggle email sending for a provider
   * 
   * @param provider - Email provider
   * @param enabled - Whether to enable email sending
   * @returns Updated configuration
   */
  async toggleEmailSending(provider: string, enabled: boolean): Promise<EmailProviderConfig | null> {
    try {
      const updated = await this.prisma.emailProviderConfig.updateMany({
        where: {
          provider,
          isActive: true,
        },
        data: {
          emailSendingEnabled: enabled,
        },
      })

      if (updated.count === 0) {
        return null
      }

      return await this.getEmailConfig(provider)
    } catch (error) {
      throw new Error(`Failed to toggle email sending: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  /**
   * Check if email sending is enabled
   * 
   * @param provider - Email provider
   * @returns True if email sending is enabled
   */
  async isEmailSendingEnabled(provider: string = 'resend'): Promise<boolean> {
    try {
      const config = await this.getEmailConfig(provider)
      return config?.emailSendingEnabled || false
    } catch (error) {
      return false
    }
  }

  /**
   * Get comprehensive email configuration status with enhanced accuracy
   * 
   * @param provider - Email provider
   * @returns Detailed configuration status
   */
  async getConfigurationStatus(provider: string = 'resend'): Promise<ConfigurationStatus> {
    try {
      // Verify database connection
      const dbConnected = await this.verifyDatabaseConnection()
      if (!dbConnected) {
        return {
          configured: false,
          complete: false,
          tested: false,
          sendingEnabled: false,
          errorDetails: 'Database connection failed'
        }
      }

      const config = await this.getEmailConfig(provider)

      if (!config) {
        return {
          configured: false,
          complete: false,
          tested: false,
          sendingEnabled: false,
          missingFields: ['provider', 'apiKey', 'fromEmail', 'fromName']
        }
      }

      // Validate configuration completeness
      const validation = this.validateConfigurationCompleteness({
        ...config,
        apiKey: 'dummy' // We know it exists if config is retrieved
      })

      const missingFields: string[] = []
      if (!config.fromEmail) missingFields.push('fromEmail')
      if (!config.fromName) missingFields.push('fromName')

      // Check if API key exists by trying to decrypt it
      let hasValidApiKey = false
      try {
        const apiKey = await this.getDecryptedApiKey(provider)
        hasValidApiKey = !!apiKey && apiKey.length > 0
      } catch (error) {
        console.error('Failed to verify API key:', error)
        missingFields.push('apiKey')
      }

      if (!hasValidApiKey) {
        missingFields.push('apiKey')
      }

      const isComplete = missingFields.length === 0 && validation.valid
      const isTested = !!config.lastTestedAt
      const lastTestSuccess = config.lastTestResult?.success

      console.log(`Configuration status for ${provider}: configured=${!!config}, complete=${isComplete}, tested=${isTested}`)

      return {
        configured: true,
        complete: isComplete,
        tested: isTested,
        sendingEnabled: config.emailSendingEnabled,
        lastTestSuccess,
        lastTestDate: config.lastTestedAt,
        missingFields: missingFields.length > 0 ? missingFields : undefined,
        errorDetails: validation.errors.length > 0 ? validation.errors.join(', ') : undefined
      }
    } catch (error) {
      console.error(`Failed to get configuration status for provider ${provider}:`, error)
      return {
        configured: false,
        complete: false,
        tested: false,
        sendingEnabled: false,
        errorDetails: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }

  /**
   * Refresh configuration status by re-reading from database
   * 
   * @param provider - Email provider
   * @returns Updated configuration status
   */
  async refreshConfigurationStatus(provider: string = 'resend'): Promise<ConfigurationStatus> {
    // Clear any potential caching by forcing a fresh read
    return await this.getConfigurationStatus(provider)
  }
}