/**
 * Tenant Portal API Client
 * 
 * Client for calling Tenant Portal APIs from Super Admin Portal
 * Implements authentication, retry logic with exponential backoff, and error handling
 */

export interface TenantProvisionConfig {
  tenantId: string
  tenantName: string
  superAdminApiUrl: string
  superAdminApiKey: string
  settings?: Record<string, any>
}

export interface TenantUsageMetrics {
  activeUsers: number
  totalUsers: number
  storageUsedMB: number
  apiCallsToday: number
  lastActivityAt?: string
}

export interface TenantAnalytics {
  appointments: number
  patients: number
  admissions: number
  prescriptions: number
  labOrders: number
}

export interface TenantHealthStatus {
  status: 'healthy' | 'degraded' | 'down'
  lastActivity: string
  errors: number
  performance: {
    avgResponseTime: number
    p95ResponseTime: number
  }
}

export class TenantPortalClient {
  private baseUrl: string
  private apiKey: string
  private maxRetries: number
  private initialRetryDelay: number

  constructor(
    baseUrl: string,
    apiKey: string,
    options?: {
      maxRetries?: number
      initialRetryDelay?: number
    }
  ) {
    this.baseUrl = baseUrl.replace(/\/$/, '') // Remove trailing slash
    this.apiKey = apiKey
    this.maxRetries = options?.maxRetries ?? 5
    this.initialRetryDelay = options?.initialRetryDelay ?? 1000 // 1 second
  }

  /**
   * Provision a new tenant instance in the Tenant Portal
   */
  async provisionTenant(config: TenantProvisionConfig): Promise<void> {
    return this.requestWithRetry(
      'POST',
      '/api/external/tenants/provision',
      config
    )
  }

  /**
   * Update tenant configuration in the Tenant Portal
   */
  async updateTenantConfig(
    tenantId: string,
    config: Partial<TenantProvisionConfig>
  ): Promise<void> {
    return this.requestWithRetry(
      'PUT',
      `/api/external/tenants/${tenantId}/config`,
      config
    )
  }

  /**
   * Get usage metrics from a tenant portal
   */
  async getUsageMetrics(tenantId: string): Promise<TenantUsageMetrics> {
    return this.requestWithRetry(
      'GET',
      `/api/external/tenants/${tenantId}/metrics/usage`
    )
  }

  /**
   * Get analytics data from a tenant portal
   */
  async getAnalytics(tenantId: string): Promise<TenantAnalytics> {
    return this.requestWithRetry(
      'GET',
      `/api/external/tenants/${tenantId}/metrics/analytics`
    )
  }

  /**
   * Get health status from a tenant portal
   */
  async getHealthStatus(tenantId: string): Promise<TenantHealthStatus> {
    return this.requestWithRetry(
      'GET',
      `/api/external/tenants/${tenantId}/metrics/health`
    )
  }

  /**
   * Notify tenant portal of status change
   */
  async notifyStatusChange(
    tenantId: string,
    status: 'active' | 'suspended' | 'deactivated',
    reason?: string
  ): Promise<void> {
    return this.requestWithRetry(
      'POST',
      `/api/external/tenants/${tenantId}/status`,
      { status, reason }
    )
  }

  /**
   * Make HTTP request with retry logic and exponential backoff
   */
  private async requestWithRetry<T>(
    method: string,
    path: string,
    body?: any
  ): Promise<T> {
    let lastError: Error | null = null
    let delay = this.initialRetryDelay

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        const response = await this.makeRequest(method, path, body)
        return response as T
      } catch (error) {
        lastError = error as Error
        
        // Don't retry on client errors (4xx)
        if (error instanceof Error && error.message.includes('4')) {
          throw error
        }

        // If this was the last attempt, throw the error
        if (attempt === this.maxRetries) {
          break
        }

        // Log retry attempt
        console.warn(
          `Tenant Portal API request failed (attempt ${attempt + 1}/${this.maxRetries + 1}): ${error}. Retrying in ${delay}ms...`
        )

        // Wait before retrying with exponential backoff
        await this.sleep(delay)
        
        // Exponential backoff: double the delay for next attempt
        delay *= 2
        
        // Cap maximum delay at 5 minutes
        delay = Math.min(delay, 5 * 60 * 1000)
      }
    }

    // All retries exhausted
    throw new Error(
      `Tenant Portal API request failed after ${this.maxRetries + 1} attempts: ${lastError?.message}`
    )
  }

  /**
   * Make HTTP request to Tenant Portal
   */
  private async makeRequest(
    method: string,
    path: string,
    body?: any
  ): Promise<any> {
    const url = `${this.baseUrl}${path}`
    
    const options: RequestInit = {
      method,
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': this.apiKey,
      },
    }

    if (body && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
      options.body = JSON.stringify(body)
    }

    const response = await fetch(url, options)

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(
        `Tenant Portal API error (${response.status}): ${errorData.error?.message || response.statusText}`
      )
    }

    // Handle 204 No Content
    if (response.status === 204) {
      return null
    }

    return response.json()
  }

  /**
   * Sleep for specified milliseconds
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms))
  }

  /**
   * Test connection to Tenant Portal
   */
  async testConnection(): Promise<boolean> {
    try {
      await this.makeRequest('GET', '/api/health')
      return true
    } catch (error) {
      console.error('Tenant Portal connection test failed:', error)
      return false
    }
  }
}

/**
 * Create Tenant Portal client from environment variables
 */
export function createTenantPortalClient(): TenantPortalClient {
  const baseUrl = process.env.TENANT_API_BASE_URL
  const apiKey = process.env.TENANT_API_KEY

  if (!baseUrl || !apiKey) {
    throw new Error(
      'TENANT_API_BASE_URL and TENANT_API_KEY environment variables are required'
    )
  }

  return new TenantPortalClient(baseUrl, apiKey)
}
