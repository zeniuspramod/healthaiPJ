import type { ResendConfig, TestConnectionResult, HealthCheckResult } from "../../types"

/**
 * Resend Provider Integration
 */
export class ResendProvider {
    private config: ResendConfig

    constructor(config: ResendConfig) {
        this.config = config
    }

    /**
     * Test connection to Resend API
     */
    async testConnection(): Promise<TestConnectionResult> {
        const startTime = Date.now()

        try {
            // Test with API key validation endpoint
            const response = await fetch("https://api.resend.com/api-keys", {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${this.config.apiKey}`,
                },
            })

            const latency = Date.now() - startTime

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    message: error.message || "Failed to connect to Resend",
                    latency,
                }
            }

            const data = await response.json()

            return {
                success: true,
                message: "Successfully connected to Resend",
                latency,
                details: {
                    keysCount: data.data?.length || 0,
                },
            }
        } catch (error: any) {
            return {
                success: false,
                message: error.message || "Connection failed",
                latency: Date.now() - startTime,
            }
        }
    }

    /**
     * Health check for Resend API
     */
    async healthCheck(): Promise<HealthCheckResult> {
        const testResult = await this.testConnection()

        return {
            status: testResult.success ? "healthy" : "down",
            message: testResult.message,
            timestamp: new Date(),
            details: {
                latency: testResult.latency,
                ...testResult.details,
            },
        }
    }

    /**
     * Send email using Resend
     */
    async sendEmail(options: {
        to: string | string[]
        subject: string
        html?: string
        text?: string
        cc?: string[]
        bcc?: string[]
        replyTo?: string
        tags?: { name: string; value: string }[]
    }): Promise<{ success: boolean; id?: string; error?: string }> {
        try {
            const response = await fetch("https://api.resend.com/emails", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${this.config.apiKey}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    from: `${this.config.fromName} <${this.config.fromEmail}>`,
                    to: Array.isArray(options.to) ? options.to : [options.to],
                    subject: options.subject,
                    ...(options.html && { html: options.html }),
                    ...(options.text && { text: options.text }),
                    ...(options.cc && { cc: options.cc }),
                    ...(options.bcc && { bcc: options.bcc }),
                    ...(options.replyTo && { reply_to: options.replyTo }),
                    ...(options.tags && { tags: options.tags }),
                }),
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.message || "Failed to send email",
                }
            }

            const data = await response.json()

            return {
                success: true,
                id: data.id,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Email send failed",
            }
        }
    }

    /**
     * Send email with attachments
     */
    async sendEmailWithAttachments(options: {
        to: string | string[]
        subject: string
        html?: string
        text?: string
        attachments: {
            filename: string
            content: string // Base64 encoded
            contentType?: string
        }[]
    }): Promise<{ success: boolean; id?: string; error?: string }> {
        try {
            const response = await fetch("https://api.resend.com/emails", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${this.config.apiKey}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    from: `${this.config.fromName} <${this.config.fromEmail}>`,
                    to: Array.isArray(options.to) ? options.to : [options.to],
                    subject: options.subject,
                    ...(options.html && { html: options.html }),
                    ...(options.text && { text: options.text }),
                    attachments: options.attachments.map(att => ({
                        filename: att.filename,
                        content: att.content,
                        ...(att.contentType && { content_type: att.contentType }),
                    })),
                }),
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.message || "Failed to send email with attachments",
                }
            }

            const data = await response.json()

            return {
                success: true,
                id: data.id,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Email send failed",
            }
        }
    }

    /**
     * Get email status
     */
    async getEmailStatus(emailId: string): Promise<{
        success: boolean
        status?: string
        error?: string
    }> {
        try {
            const response = await fetch(`https://api.resend.com/emails/${emailId}`, {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${this.config.apiKey}`,
                },
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.message || "Failed to get email status",
                }
            }

            const data = await response.json()

            return {
                success: true,
                status: data.last_event,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Status check failed",
            }
        }
    }
}

/**
 * Create Resend provider instance
 */
export function createResendProvider(config: ResendConfig): ResendProvider {
    return new ResendProvider(config)
}
