// Integration Types and Interfaces for Services

export type IntegrationCategory = "llm" | "sms" | "voice" | "messaging" | "video" | "email" | "other"

export type IntegrationStatus = "active" | "inactive" | "error"

export type HealthStatus = "healthy" | "degraded" | "down" | "unknown"

export interface IntegrationConfig {
    [key: string]: string | number | boolean | null
}

export interface Integration {
    id: string
    tenantId: string
    name: string
    provider: string
    category: IntegrationCategory
    status: IntegrationStatus
    isPrimary: boolean
    priority: number
    config: IntegrationConfig
    metadata?: Record<string, any>
    healthStatus?: HealthStatus
    lastHealthCheck?: Date
    usageStats?: UsageStats
    createdAt: Date
    updatedAt: Date
}

export interface UsageStats {
    requestsToday: number
    requestsThisMonth: number
    lastRequestAt?: Date
    errorCount?: number
    averageLatency?: number
}

export interface TestConnectionResult {
    success: boolean
    message: string
    latency?: number
    timestamp?: Date
    details?: Record<string, any>
}

export interface HealthCheckResult {
    status: HealthStatus
    message: string
    timestamp: Date
    details?: Record<string, any>
}

// Provider-specific config interfaces for LLM
export interface AnthropicConfig {
    apiKey: string
    model?: string
    maxTokens?: number
}

export interface OpenAIConfig {
    apiKey: string
    organizationId?: string
    model?: string
    temperature?: number
    maxTokens?: number
}

export interface GeminiConfig {
    apiKey: string
    model?: string
    projectId?: string
    temperature?: number
    maxTokens?: number
}

export interface LlamaConfig {
    provider: "replicate" | "together" | "self-hosted"
    apiKey: string
    endpoint?: string
    model?: string
    temperature?: number
    maxTokens?: number
}

// Provider-specific config interfaces for Messaging
export interface TwilioConfig {
    accountSid: string
    authToken: string
    phoneNumber: string
    messagingServiceSid?: string
}

export interface WhatsAppConfig {
    phoneNumberId: string
    accessToken: string
    businessAccountId: string
}

export interface TelegramConfig {
    botToken: string
    webhookUrl?: string
}

// Provider-specific config interfaces for email
export interface SendGridConfig {
    apiKey: string
    fromEmail: string
    fromName: string
    replyTo?: string
}

export interface ResendConfig {
    apiKey: string
    fromEmail: string
    fromName: string
}

export interface DailyConfig {
    apiKey: string
    domain: string
    defaultRoomProperties?: Record<string, any>
}

// Email sending interface
export interface EmailOptions {
    to: string | string[]
    subject: string
    html?: string
    text?: string
    cc?: string[]
    bcc?: string[]
    replyTo?: string
    tags?: { name: string; value: string }[]
    attachments?: {
        filename: string
        content: string
        contentType?: string
    }[]
}

export interface EmailResult {
    success: boolean
    id?: string
    messageId?: string
    error?: string
}

export interface ConfigField {
    key: string
    label: string
    type: "text" | "password" | "number" | "select" | "url"
    placeholder?: string
    description?: string
    required: boolean
    options?: { label: string; value: string }[]
    validation?: {
        pattern?: string
        min?: number
        max?: number
    }
}

export interface IntegrationTemplate {
    id: string
    name: string
    provider: string
    category: IntegrationCategory
    description: string
    isPopular?: boolean
    configFields: ConfigField[]
    documentation?: string
}
