/**
 * Third-Party Integration Template
 * 
 * MANDATORY: All third-party integrations MUST follow this exact structure
 * 
 * AI AGENT RULES:
 * 1. ALWAYS use @healthai/integrations package for third-party services
 * 2. NEVER import third-party libraries directly in apps
 * 3. ALWAYS implement testConnection() and healthCheck()
 * 4. ALWAYS handle errors properly
 * 5. ALWAYS use TypeScript strict mode
 * 6. Keep integration logic in @healthai/integrations package ONLY
 */

import type { TestConnectionResult, HealthCheckResult } from '@healthai/integrations'

// ============================================================================
// SECTION 1: CONFIGURATION INTERFACE (Required)
// ============================================================================

/**
 * Configuration interface for [Provider] integration
 * 
 * Rules:
 * - Define ALL required configuration fields
 * - Use TypeScript strict types
 * - Document each field
 */
export interface [Provider]Config {
  // Required fields
  apiKey: string
  // [field]: [type]
  
  // Optional fields
  // [field]?: [type]
  
  // Example:
  // accountId: string
  // apiSecret: string
  // endpoint?: string
  // timeout?: number
}

// ============================================================================
// SECTION 2: PROVIDER CLASS (Required)
// ============================================================================

/**
 * [Provider] Integration Provider
 * 
 * Purpose: [WHAT_THIS_INTEGRATION_DOES]
 * 
 * Features:
 * - [FEATURE_1]
 * - [FEATURE_2]
 * - [FEATURE_3]
 * 
 * Usage:
 * ```typescript
 * const provider = new [Provider]Provider(config)
 * const result = await provider.[method]()
 * ```
 */
export class [Provider]Provider {
  private config: [Provider]Config
  private baseUrl = '[API_BASE_URL]'
  
  constructor(config: [Provider]Config) {
    this.config = config
  }
  
  // ==========================================================================
  // SECTION 3: CONNECTION TESTING (Required - ALWAYS)
  // ==========================================================================
  
  /**
   * Test connection to [Provider] API
   * 
   * CRITICAL: This MUST be implemented for ALL integrations
   * Used to verify credentials and API availability
   * 
   * @returns TestConnectionResult with success status and latency
   */
  async testConnection(): Promise<TestConnectionResult> {
    const startTime = Date.now()
    
    try {
      // Make a simple API call to test connection
      const response = await fetch(`${this.baseUrl}/[test-endpoint]`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.config.apiKey}`,
          // Add other required headers
        }
      })
      
      const latency = Date.now() - startTime
      
      if (!response.ok) {
        const error = await response.json()
        return {
          success: false,
          message: error.message || 'Failed to connect to [Provider]',
          latency
        }
      }
      
      const data = await response.json()
      
      return {
        success: true,
        message: 'Successfully connected to [Provider]',
        latency,
        details: {
          // Include relevant connection details
          // [field]: data.[field]
        }
      }
      
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Connection failed',
        latency: Date.now() - startTime
      }
    }
  }
  
  /**
   * Health check for [Provider] API
   * 
   * CRITICAL: This MUST be implemented for ALL integrations
   * Used for monitoring and alerting
   * 
   * @returns HealthCheckResult with status and timestamp
   */
  async healthCheck(): Promise<HealthCheckResult> {
    const testResult = await this.testConnection()
    
    return {
      status: testResult.success ? 'healthy' : 'down',
      message: testResult.message,
      timestamp: new Date(),
      details: {
        latency: testResult.latency,
        ...testResult.details
      }
    }
  }
  
  // ==========================================================================
  // SECTION 4: CORE METHODS (Required)
  // ==========================================================================
  
  /**
   * [Method description]
   * 
   * Purpose: [WHAT_THIS_METHOD_DOES]
   * 
   * @param [param] - [description]
   * @returns Promise with success status and result
   */
  async [methodName]([params]): Promise<{
    success: boolean
    [resultField]?: [type]
    error?: string
  }> {
    try {
      // Build request
      const body = {
        // [field]: [value]
      }
      
      // Make API call
      const response = await fetch(`${this.baseUrl}/[endpoint]`, {
        method: '[HTTP_METHOD]',
        headers: {
          'Authorization': `Bearer ${this.config.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      })
      
      // Handle error response
      if (!response.ok) {
        const error = await response.json()
        return {
          success: false,
          error: error.message || '[Operation] failed'
        }
      }
      
      // Parse success response
      const data = await response.json()
      
      return {
        success: true,
        [resultField]: data.[field]
      }
      
    } catch (error: any) {
      return {
        success: false,
        error: error.message || '[Operation] failed'
      }
    }
  }
  
  // ==========================================================================
  // SECTION 5: HELPER METHODS (Private)
  // ==========================================================================
  
  /**
   * Get authorization header
   * 
   * @returns Authorization header value
   */
  private getAuthHeader(): string {
    return `Bearer ${this.config.apiKey}`
  }
  
  /**
   * Build request headers
   * 
   * @returns Headers object
   */
  private getHeaders(): Record<string, string> {
    return {
      'Authorization': this.getAuthHeader(),
      'Content-Type': 'application/json',
      // Add other required headers
    }
  }
  
  /**
   * Handle API error
   * 
   * @param error - Error object
   * @returns Formatted error message
   */
  private handleError(error: any): string {
    if (error.response) {
      // API error response
      return error.response.data?.message || 'API request failed'
    }
    
    if (error.request) {
      // Network error
      return 'Network error - unable to reach [Provider] API'
    }
    
    // Other errors
    return error.message || 'Unknown error occurred'
  }
  
  // ==========================================================================
  // SECTION 6: WEBHOOK HANDLING (If Applicable)
  // ==========================================================================
  
  /**
   * Verify webhook signature
   * 
   * CRITICAL: ALWAYS verify webhook signatures for security
   * 
   * @param payload - Webhook payload
   * @param signature - Webhook signature
   * @returns true if signature is valid
   */
  verifyWebhookSignature(payload: string, signature: string): boolean {
    if (!this.config.[webhookSecret]) {
      console.warn('[Provider] webhook secret not configured')
      return false
    }
    
    try {
      // Implement signature verification logic
      // This varies by provider
      
      // Example: HMAC SHA256
      const crypto = require('crypto')
      const expectedSignature = crypto
        .createHmac('sha256', this.config.[webhookSecret])
        .update(payload, 'utf8')
        .digest('hex')
      
      return crypto.timingSafeEqual(
        Buffer.from(expectedSignature),
        Buffer.from(signature)
      )
      
    } catch (error) {
      console.error('[Provider] webhook signature verification failed:', error)
      return false
    }
  }
  
  /**
   * Parse webhook event
   * 
   * @param payload - Webhook payload
   * @returns Parsed event data
   */
  parseWebhookEvent(payload: string): any {
    try {
      const event = JSON.parse(payload)
      
      // Validate event structure
      if (!event.type || !event.data) {
        throw new Error('Invalid webhook event structure')
      }
      
      return event
      
    } catch (error) {
      console.error('[Provider] webhook parsing failed:', error)
      throw error
    }
  }
}

// ============================================================================
// SECTION 7: FACTORY FUNCTION (Required)
// ============================================================================

/**
 * Create [Provider] provider instance
 * 
 * Factory function for creating provider instances
 * 
 * @param config - Provider configuration
 * @returns [Provider]Provider instance
 */
export function create[Provider]Provider(config: [Provider]Config): [Provider]Provider {
  return new [Provider]Provider(config)
}

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [ ] Section 1: Configuration interface defined
// [ ] Section 2: Provider class implemented
// [ ] Section 3: testConnection() implemented
// [ ] Section 3: healthCheck() implemented
// [ ] Section 4: Core methods implemented
// [ ] Section 5: Helper methods (if needed)
// [ ] Section 6: Webhook handling (if applicable)
// [ ] Section 7: Factory function exported
// [ ] Proper error handling
// [ ] TypeScript strict mode
// [ ] JSDoc comments
// [ ] No direct third-party imports in apps

// ============================================================================
// CRITICAL RULES
// ============================================================================
// 1. ALWAYS use @healthai/integrations package
//    ✅ import { TwilioProvider } from '@healthai/integrations'
//    ❌ import twilio from 'twilio'
//
// 2. ALWAYS implement testConnection() and healthCheck()
//    ✅ Required for ALL integrations
//    ❌ Cannot skip these methods
//
// 3. ALWAYS handle errors properly
//    ✅ Try-catch blocks, error messages
//    ❌ Unhandled promise rejections
//
// 4. ALWAYS verify webhook signatures
//    ✅ Security critical
//    ❌ Never trust webhook data without verification
//
// 5. NEVER import third-party libraries directly in apps
//    ✅ All integrations in @healthai/integrations
//    ❌ Direct imports in apps/diagnostic-center

// ============================================================================
// PACKAGE RULES (CRITICAL)
// ============================================================================
// MANDATORY: All third-party integrations in @healthai/integrations package
// ✅ packages/integrations/src/adapters/[category]/[provider].ts
// ❌ apps/diagnostic-center/lib/integrations/[provider].ts
//
// MANDATORY: Apps import from @healthai/integrations
// ✅ import { TwilioProvider } from '@healthai/integrations'
// ❌ import twilio from 'twilio'
//
// MANDATORY: Keep integration logic centralized
// ✅ Single source of truth in @healthai/integrations
// ❌ Duplicate integration logic across apps

// ============================================================================
// EXAMPLE USAGE
// ============================================================================

/*
// Example: Twilio SMS Integration

import type { TestConnectionResult, HealthCheckResult } from '@healthai/integrations'

export interface TwilioConfig {
  accountSid: string
  authToken: string
  phoneNumber: string
  messagingServiceSid?: string
}

export class TwilioProvider {
  private config: TwilioConfig
  private baseUrl = 'https://api.twilio.com/2010-04-01'
  
  constructor(config: TwilioConfig) {
    this.config = config
  }
  
  async testConnection(): Promise<TestConnectionResult> {
    const startTime = Date.now()
    
    try {
      const auth = Buffer.from(
        `${this.config.accountSid}:${this.config.authToken}`
      ).toString('base64')
      
      const response = await fetch(
        `${this.baseUrl}/Accounts/${this.config.accountSid}.json`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Basic ${auth}`
          }
        }
      )
      
      const latency = Date.now() - startTime
      
      if (!response.ok) {
        const error = await response.json()
        return {
          success: false,
          message: error.message || 'Failed to connect to Twilio',
          latency
        }
      }
      
      const data = await response.json()
      
      return {
        success: true,
        message: 'Successfully connected to Twilio',
        latency,
        details: {
          accountStatus: data.status,
          accountType: data.type
        }
      }
      
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Connection failed',
        latency: Date.now() - startTime
      }
    }
  }
  
  async healthCheck(): Promise<HealthCheckResult> {
    const testResult = await this.testConnection()
    
    return {
      status: testResult.success ? 'healthy' : 'down',
      message: testResult.message,
      timestamp: new Date(),
      details: {
        latency: testResult.latency,
        ...testResult.details
      }
    }
  }
  
  async sendSMS(
    to: string,
    message: string
  ): Promise<{
    success: boolean
    messageId?: string
    error?: string
  }> {
    try {
      const auth = Buffer.from(
        `${this.config.accountSid}:${this.config.authToken}`
      ).toString('base64')
      
      const body = new URLSearchParams({
        To: to,
        From: this.config.phoneNumber,
        Body: message
      })
      
      const response = await fetch(
        `${this.baseUrl}/Accounts/${this.config.accountSid}/Messages.json`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          body: body.toString()
        }
      )
      
      if (!response.ok) {
        const error = await response.json()
        return {
          success: false,
          error: error.message || 'Failed to send SMS'
        }
      }
      
      const data = await response.json()
      
      return {
        success: true,
        messageId: data.sid
      }
      
    } catch (error: any) {
      return {
        success: false,
        error: error.message || 'SMS send failed'
      }
    }
  }
}

export function createTwilioProvider(config: TwilioConfig): TwilioProvider {
  return new TwilioProvider(config)
}
*/
