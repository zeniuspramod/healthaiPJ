// Integration Types and Interfaces for Super Admin Portal

export type IntegrationCategory = "llm" | "sms" | "voice" | "messaging" | "video" | "email" | "other"

export type IntegrationStatus = "active" | "inactive" | "error"

export type HealthStatus = "healthy" | "degraded" | "down" | "unknown"

export interface IntegrationConfig {
    [key: string]: string | number | boolean | null
}

export interface TestConnectionResult {
    success: boolean
    message: string
    latency?: number
    details?: Record<string, any>
}

export interface HealthCheckResult {
    status: HealthStatus
    message: string
    timestamp: Date
    details?: Record<string, any>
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
}

export interface EmailResult {
    success: boolean
    id?: string
    messageId?: string
    error?: string
}