import type { TestConnectionResult, HealthCheckResult } from "../../types"

/**
 * Exotel Configuration
 */
export interface ExotelConfig {
    apiKey: string
    apiToken: string
    accountSid: string
    callerId: string
}

/**
 * Exotel Provider Integration
 * Popular voice provider in India
 */
export class ExotelProvider {
    private config: ExotelConfig
    private baseUrl: string

    constructor(config: ExotelConfig) {
        this.config = config
        this.baseUrl = `https://api.exotel.com/v1/Accounts/${config.accountSid}`
    }

    /**
     * Get Basic Auth header
     */
    private getAuthHeader(): string {
        const auth = Buffer.from(`${this.config.apiKey}:${this.config.apiToken}`).toString("base64")
        return `Basic ${auth}`
    }

    /**
     * Test connection to Exotel API
     */
    async testConnection(): Promise<TestConnectionResult> {
        const startTime = Date.now()

        try {
            // Test with fetching account details
            const response = await fetch(`${this.baseUrl}`, {
                method: "GET",
                headers: {
                    "Authorization": this.getAuthHeader(),
                },
            })

            const latency = Date.now() - startTime

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    message: error.RestException?.Message || "Failed to connect to Exotel",
                    latency,
                }
            }

            const data = await response.json()

            return {
                success: true,
                message: "Successfully connected to Exotel",
                latency,
                details: {
                    accountSid: this.config.accountSid,
                    status: data.Account?.Status || "active",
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
     * Health check for Exotel API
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
     * Make a call using Exotel
     */
    async makeCall(
        to: string,
        callbackUrl: string,
        customField?: string
    ): Promise<{ success: boolean; callSid?: string; error?: string }> {
        try {
            const params = new URLSearchParams({
                From: this.config.callerId,
                To: to,
                Url: callbackUrl,
            })

            if (customField) {
                params.append("CustomField", customField)
            }

            const response = await fetch(`${this.baseUrl}/Calls/connect`, {
                method: "POST",
                headers: {
                    "Authorization": this.getAuthHeader(),
                    "Content-Type": "application/x-www-form-urlencoded",
                },
                body: params.toString(),
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.RestException?.Message || "Failed to make call",
                }
            }

            const data = await response.json()

            return {
                success: true,
                callSid: data.Call?.Sid,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Call failed",
            }
        }
    }

    /**
     * Send SMS using Exotel
     */
    async sendSMS(to: string, message: string): Promise<{ success: boolean; smsSid?: string; error?: string }> {
        try {
            const params = new URLSearchParams({
                From: this.config.callerId,
                To: to,
                Body: message,
            })

            const response = await fetch(`${this.baseUrl}/Sms/send`, {
                method: "POST",
                headers: {
                    "Authorization": this.getAuthHeader(),
                    "Content-Type": "application/x-www-form-urlencoded",
                },
                body: params.toString(),
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.RestException?.Message || "Failed to send SMS",
                }
            }

            const data = await response.json()

            return {
                success: true,
                smsSid: data.SMSMessage?.Sid,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "SMS send failed",
            }
        }
    }

    /**
     * Get call details
     */
    async getCallDetails(callSid: string): Promise<{ success: boolean; call?: any; error?: string }> {
        try {
            const response = await fetch(`${this.baseUrl}/Calls/${callSid}`, {
                method: "GET",
                headers: {
                    "Authorization": this.getAuthHeader(),
                },
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.RestException?.Message || "Failed to get call details",
                }
            }

            const data = await response.json()

            return {
                success: true,
                call: data.Call,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Call details retrieval failed",
            }
        }
    }
}

/**
 * Create Exotel provider instance
 */
export function createExotelProvider(config: ExotelConfig): ExotelProvider {
    return new ExotelProvider(config)
}
