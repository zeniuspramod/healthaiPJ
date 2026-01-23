/**
 * Environment Configuration Management
 * Centralized configuration access for the integrated tenant portal
 */

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface DatabaseConfig {
  managementUrl: string
  applicationUrl: string
  diagnosticUrl?: string
  encryptionKey: string
  legacyEncryptionKey?: string
}

export interface AuthConfig {
  authGatewayUrl: string
  sessionSecret: string
  nextAuthSecret?: string // Legacy support
  nextAuthUrl?: string // Legacy support
}

export interface RedisConfig {
  host: string
  port: number
  password?: string
  tls?: boolean
}

export interface PlatformConfig {
  superAdminApiUrl: string
  superAdminApiKey: string
  tenantId?: string
  tenantName?: string
  appUrl: string
}

export interface HealthcareConfig {
  jitsiDomain: string
  matchingThreshold: number
}

export interface PaymentConfig {
  provider: string
  currency: string
  currencySymbol: string
  taxEnabled: boolean
  taxRate: number
  razorpay: {
    keyId?: string
    apiKey?: string
    secretKey?: string
    testMode: boolean
  }
}

export interface BuildConfig {
  resilienceEnabled: boolean
  outputDir: string
  nodeEnv: string
}

export interface MonitoringConfig {
  performanceEnabled: boolean
  loggingEndpoint?: string
  loggingApiKey?: string
  monitoringEndpoint?: string
  monitoringApiKey?: string
  slowQueryThreshold: number
  memoryThreshold: number
  responseTimeThreshold: number
}

export interface PortalUrls {
  tenant: string
  patient: string
  diagnostic: string
  superAdmin: string
}

export interface AppConfig {
  database: DatabaseConfig
  auth: AuthConfig
  redis: RedisConfig
  platform: PlatformConfig
  healthcare: HealthcareConfig
  payment: PaymentConfig
  build: BuildConfig
  monitoring: MonitoringConfig
  urls: PortalUrls
  isDevelopment: boolean
  isProduction: boolean
}

// ============================================
// CONFIGURATION LOADER
// ============================================

class EnvironmentConfig {
  private static instance: AppConfig | null = null

  /**
   * Get the application configuration
   */
  static getConfig(): AppConfig {
    if (!this.instance) {
      this.instance = this.loadConfig()
    }
    return this.instance
  }

  /**
   * Load configuration from environment variables
   */
  private static loadConfig(): AppConfig {
    const nodeEnv = process.env.NODE_ENV || "development"
    const isDevelopment = nodeEnv === "development"
    const isProduction = nodeEnv === "production"

    return {
      database: {
        managementUrl: this.getRequired("MANAGEMENT_DATABASE_URL"),
        applicationUrl: this.getRequired("DATABASE_URL"),
        diagnosticUrl: process.env.DIAGNOSTIC_DATABASE_URL,
        encryptionKey: this.getRequired("DATABASE_ENCRYPTION_KEY"),
        legacyEncryptionKey: process.env.DB_ENCRYPTION_KEY,
      },
      auth: {
        authGatewayUrl: this.getRequired("AUTH_GATEWAY_URL"),
        sessionSecret: this.getRequired("SESSION_SECRET"),
        nextAuthSecret: process.env.NEXTAUTH_SECRET,
        nextAuthUrl: process.env.NEXTAUTH_URL,
      },
      redis: {
        host: process.env.REDIS_HOST || "localhost",
        port: parseInt(process.env.REDIS_PORT || "6379"),
        password: process.env.REDIS_PASSWORD,
        tls: process.env.REDIS_TLS === "true",
      },
      platform: {
        superAdminApiUrl: this.getRequired("SUPER_ADMIN_API_BASE_URL"),
        superAdminApiKey: this.getRequired("SUPER_ADMIN_API_KEY"),
        tenantId: process.env.TENANT_ID,
        tenantName: process.env.TENANT_NAME,
        appUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3001",
      },
      healthcare: {
        jitsiDomain: process.env.NEXT_PUBLIC_JITSI_DOMAIN || "meet.jit.si",
        matchingThreshold: parseFloat(process.env.MATCHING_ALGORITHM_THRESHOLD || "0.8"),
      },
      payment: {
        provider: process.env.PAYMENT_GATEWAY_PROVIDER || "razorpay",
        currency: process.env.DEFAULT_CURRENCY || "INR",
        currencySymbol: process.env.CURRENCY_SYMBOL || "₹",
        taxEnabled: process.env.TAX_ENABLED === "true",
        taxRate: parseFloat(process.env.TAX_RATE || "0"),
        razorpay: {
          keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
          apiKey: process.env.RAZORPAY_API_KEY,
          secretKey: process.env.RAZORPAY_SECRET_KEY,
          testMode: process.env.RAZORPAY_TEST_MODE !== "false",
        },
      },
      build: {
        resilienceEnabled: process.env.BUILD_RESILIENCE_ENABLED === "true",
        outputDir: process.env.NEXT_BUILD_OUTPUT_DIR || ".next",
        nodeEnv,
      },
      monitoring: {
        performanceEnabled: process.env.PERFORMANCE_MONITORING === "true" || isDevelopment,
        loggingEndpoint: process.env.LOGGING_ENDPOINT,
        loggingApiKey: process.env.LOGGING_API_KEY,
        monitoringEndpoint: process.env.MONITORING_ENDPOINT,
        monitoringApiKey: process.env.MONITORING_API_KEY,
        slowQueryThreshold: parseInt(process.env.SLOW_QUERY_THRESHOLD || "1000"),
        memoryThreshold: parseInt(process.env.MEMORY_THRESHOLD || "500"),
        responseTimeThreshold: parseInt(process.env.RESPONSE_TIME_THRESHOLD || "5000"),
      },
      urls: {
        tenant: process.env.NEXT_PUBLIC_TENANT_PORTAL_URL || "http://localhost:3001",
        patient: process.env.NEXT_PUBLIC_PATIENT_PORTAL_URL || "http://localhost:3002",
        diagnostic: process.env.NEXT_PUBLIC_DIAGNOSTIC_PORTAL_URL || "http://localhost:3003",
        superAdmin: process.env.NEXT_PUBLIC_SUPER_ADMIN_PORTAL_URL || "http://localhost:3000",
      },
      isDevelopment,
      isProduction,
    }
  }

  /**
   * Get required environment variable
   */
  private static getRequired(key: string): string {
    const value = process.env[key]
    if (!value) {
      throw new Error(`Required environment variable ${key} is not set`)
    }
    return value
  }

  /**
   * Validate configuration
   */
  static validateConfig(): { valid: boolean; errors: string[] } {
    const errors: string[] = []

    try {
      const config = this.getConfig()

      // Validate database configuration
      if (!config.database.managementUrl) {
        errors.push("MANAGEMENT_DATABASE_URL is required")
      }
      if (!config.database.applicationUrl) {
        errors.push("DATABASE_URL is required")
      }
      if (!config.database.encryptionKey) {
        errors.push("DATABASE_ENCRYPTION_KEY is required")
      }

      // Validate auth configuration
      if (!config.auth.authGatewayUrl) {
        errors.push("AUTH_GATEWAY_URL is required")
      }
      if (!config.auth.sessionSecret) {
        errors.push("SESSION_SECRET is required")
      }

      // Validate platform configuration
      if (!config.platform.superAdminApiUrl) {
        errors.push("SUPER_ADMIN_API_BASE_URL is required")
      }
      if (!config.platform.superAdminApiKey) {
        errors.push("SUPER_ADMIN_API_KEY is required")
      }

      // Validate production-specific requirements
      // Only enforce production secret validation when explicitly deploying
      const isExplicitProduction =
        process.env.EXPLICIT_PRODUCTION === "true" ||
        process.env.VERCEL_ENV === "production" ||
        process.env.RAILWAY_ENVIRONMENT === "production"

      if (config.isProduction && isExplicitProduction) {
        if (config.database.encryptionKey === "MTIzNDU2Nzg5MDEyMzQ1Njc4OTAxMjM0NTY3ODkwMTI=") {
          errors.push("DATABASE_ENCRYPTION_KEY must be changed in production")
        }
        if (config.auth.sessionSecret === "super_secret_session_key_change_me_in_prod") {
          errors.push("SESSION_SECRET must be changed in production")
        }
        if (config.platform.superAdminApiKey === "super-admin-api-key-change-me-in-production") {
          errors.push("SUPER_ADMIN_API_KEY must be changed in production")
        }
      }

      return { valid: errors.length === 0, errors }
    } catch (error) {
      errors.push(`Configuration validation failed: ${error instanceof Error ? error.message : "Unknown error"}`)
      return { valid: false, errors }
    }
  }

  /**
   * Get database configuration for specific database
   */
  static getDatabaseConfig(type: "management" | "application" | "diagnostic" = "application"): string {
    const config = this.getConfig()

    switch (type) {
      case "management":
        return config.database.managementUrl
      case "application":
        return config.database.applicationUrl
      case "diagnostic":
        if (!config.database.diagnosticUrl) {
          throw new Error("Diagnostic database URL is not configured")
        }
        return config.database.diagnosticUrl
      default:
        throw new Error(`Unknown database type: ${type}`)
    }
  }

  /**
   * Get legacy configuration for backward compatibility
   */
  static getLegacyConfig() {
    const config = this.getConfig()
    return {
      DATABASE_URL: config.database.applicationUrl,
      NEXTAUTH_SECRET: config.auth.nextAuthSecret,
      NEXTAUTH_URL: config.auth.nextAuthUrl,
      SUPER_ADMIN_API_BASE_URL: config.platform.superAdminApiUrl,
      SUPER_ADMIN_API_KEY: config.platform.superAdminApiKey,
      NEXT_PUBLIC_JITSI_DOMAIN: config.healthcare.jitsiDomain,
      MATCHING_ALGORITHM_THRESHOLD: config.healthcare.matchingThreshold.toString(),
      PAYMENT_GATEWAY_PROVIDER: config.payment.provider,
      DEFAULT_CURRENCY: config.payment.currency,
      CURRENCY_SYMBOL: config.payment.currencySymbol,
      TAX_ENABLED: config.payment.taxEnabled.toString(),
      TAX_RATE: config.payment.taxRate.toString(),
      NEXT_PUBLIC_RAZORPAY_KEY_ID: config.payment.razorpay.keyId,
      RAZORPAY_API_KEY: config.payment.razorpay.apiKey,
      RAZORPAY_SECRET_KEY: config.payment.razorpay.secretKey,
      RAZORPAY_TEST_MODE: config.payment.razorpay.testMode.toString(),
    }
  }
}

// ============================================
// EXPORTS
// ============================================

export default EnvironmentConfig

// Convenience exports
export const getConfig = () => EnvironmentConfig.getConfig()
export const validateConfig = () => EnvironmentConfig.validateConfig()
export const getDatabaseConfig = (type?: "management" | "application" | "diagnostic") =>
  EnvironmentConfig.getDatabaseConfig(type)
export const getLegacyConfig = () => EnvironmentConfig.getLegacyConfig()

// Type exports
export type { AppConfig, DatabaseConfig, AuthConfig, PlatformConfig }
