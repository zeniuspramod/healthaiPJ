import type { TestConnectionResult, HealthCheckResult } from "../../types"

/**
 * Gupshup SMS Configuration
 */
export interface GupshupConfig {
    apiKey: string
    appName: string
    senderId: string
}

/**
 * Gupshup Provider Integration
 * Popular SMS provider in India
 */
export class GupshupProvider {
    private config: GupshupConfig

    constructor(config: GupshupConfig) {
        this.config = config
    }

    /**
     * Test connection to Gupshup API
     */
    async testConnection(): Promise<TestConnectionResult> {
        const startTime = Date.now()

        try {
            // Test with balance check endpoint
            const response = await fetch(
                `https://enterprise.smsgupshup.com/GatewayAPI/rest?method=balance&format=json&auth_scheme=plain&userid=${this.config.appName}&password=${this.config.apiKey}`,
                {
                    method: "GET",
                }
            )

            const latency = Date.now() - startTime

            if (!response.ok) {
                return {
                    success: false,
                    message: "Failed to connect to Gupshup",
                    latency,
                }
            }

            const data = await response.json()

            // Check if response indicates success
            if (data.response && data.response.status === "success") {
                return {
                    success: true,
                    message: "Successfully connected to Gupshup",
                    latency,
                    details: {
                        balance: data.response.balance,
                        appName: this.config.appName,
                    },
                }
            }

            return {
                success: false,
                message: data.response?.message || "Authentication failed",
                latency,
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
     * Health check for Gupshup API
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
     * Send SMS using Gupshup
     */
    async sendSMS(to: string, message: string): Promise<{ success: boolean; messageId?: string; error?: string }> {
        try {
            const params = new URLSearchParams({
                method: "SendMessage",
                send_to: to,
                msg: message,
                msg_type: "TEXT",
                userid: this.config.appName,
                auth_scheme: "plain",
                password: this.config.apiKey,
                v: "1.1",
                format: "json",
                mask: this.config.senderId,
            })

            const response = await fetch(
                `https://enterprise.smsgupshup.com/GatewayAPI/rest?${params.toString()}`,
                {
                    method: "GET",
                }
            )

            if (!response.ok) {
                return {
                    success: false,
                    error: "Failed to send SMS",
                }
            }

            const data = await response.json()

            if (data.response && data.response.status === "success") {
                return {
                    success: true,
                    messageId: data.response.id,
                }
            }

            return {
                success: false,
                error: data.response?.details || "SMS send failed",
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "SMS send failed",
            }
        }
    }
}

/**
 * Create Gupshup provider instance
 */
export function createGupshupProvider(config: GupshupConfig): GupshupProvider {
    return new GupshupProvider(config)
}
