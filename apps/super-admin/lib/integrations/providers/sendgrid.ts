import type { SendGridConfig, TestConnectionResult, HealthCheckResult, EmailOptions, EmailResult } from "../types"

/**
 * SendGrid Provider Integration for Super Admin Portal
 */
export class SendGridProvider {
    private config: SendGridConfig

    constructor(config: SendGridConfig) {
        this.config = config
    }

    /**
     * Test connection to SendGrid API
     */
    async testConnection(): Promise<TestConnectionResult> {
        const startTime = Date.now()

        try {
            const response = await fetch("https://api.sendgrid.com/v3/user/profile", {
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
                    message: error.errors?.[0]?.message || "Failed to connect to SendGrid",
                    latency,
                }
            }

            const data = await response.json()

            return {
                success: true,
                message: "Successfully connected to SendGrid",
                latency,
                details: {
                    email: data.email,
                    username: data.username,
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
     * Health check for SendGrid API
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
     * Send email using SendGrid
     */
    async sendEmail(options: EmailOptions): Promise<EmailResult> {
        try {
            const personalizations = [{
                to: Array.isArray(options.to)
                    ? options.to.map(email => ({ email }))
                    : [{ email: options.to }],
                ...(options.cc && { cc: options.cc.map(email => ({ email })) }),
                ...(options.bcc && { bcc: options.bcc.map(email => ({ email })) }),
            }]

            const response = await fetch("https://api.sendgrid.com/v3/mail/send", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${this.config.apiKey}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    personalizations,
                    from: {
                        email: this.config.fromEmail,
                        name: this.config.fromName,
                    },
                    reply_to: this.config.replyTo ? { email: this.config.replyTo } : undefined,
                    subject: options.subject,
                    content: [
                        ...(options.html ? [{ type: "text/html", value: options.html }] : []),
                        ...(options.text ? [{ type: "text/plain", value: options.text }] : []),
                    ],
                }),
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.errors?.[0]?.message || "Failed to send email",
                }
            }

            // SendGrid returns 202 with X-Message-Id header
            const messageId = response.headers.get("X-Message-Id")

            return {
                success: true,
                messageId: messageId || undefined,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Email send failed",
            }
        }
    }
}

/**
 * Create SendGrid provider instance
 */
export function createSendGridProvider(config: SendGridConfig): SendGridProvider {
    return new SendGridProvider(config)
}