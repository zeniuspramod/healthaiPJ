import type { TestConnectionResult, HealthCheckResult } from "../../types"

/**
 * Mixpanel Configuration
 */
export interface MixpanelConfig {
    projectToken: string
    apiSecret: string
}

/**
 * Mixpanel Provider Integration
 * Product analytics for healthcare applications
 */
export class MixpanelProvider {
    private config: MixpanelConfig
    private baseUrl = "https://api.mixpanel.com"

    constructor(config: MixpanelConfig) {
        this.config = config
    }

    /**
     * Get Basic Auth header
     */
    private getAuthHeader(): string {
        const auth = Buffer.from(`${this.config.apiSecret}:`).toString("base64")
        return `Basic ${auth}`
    }

    /**
     * Test connection to Mixpanel API
     */
    async testConnection(): Promise<TestConnectionResult> {
        const startTime = Date.now()

        try {
            // Test with a simple track event
            const eventData = {
                event: "test_connection",
                properties: {
                    token: this.config.projectToken,
                    distinct_id: "test_user",
                    time: Math.floor(Date.now() / 1000),
                    test: true,
                },
            }

            const response = await fetch(`${this.baseUrl}/track`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify([eventData]),
            })

            const latency = Date.now() - startTime

            if (!response.ok) {
                return {
                    success: false,
                    message: "Failed to connect to Mixpanel",
                    latency,
                }
            }

            const data = await response.json()

            // Mixpanel returns {status: 1, error: null} on success
            if (data.status === 1) {
                return {
                    success: true,
                    message: "Successfully connected to Mixpanel",
                    latency,
                    details: {
                        projectToken: this.config.projectToken,
                    },
                }
            }

            return {
                success: false,
                message: data.error || "Connection failed",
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
     * Health check for Mixpanel API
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
     * Track event
     */
    async trackEvent(
        distinctId: string,
        event: string,
        properties?: Record<string, any>
    ): Promise<{ success: boolean; error?: string }> {
        try {
            const eventData = {
                event,
                properties: {
                    token: this.config.projectToken,
                    distinct_id: distinctId,
                    time: Math.floor(Date.now() / 1000),
                    ...properties,
                },
            }

            const response = await fetch(`${this.baseUrl}/track`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify([eventData]),
            })

            if (!response.ok) {
                return {
                    success: false,
                    error: "Failed to track event",
                }
            }

            const data = await response.json()

            if (data.status === 1) {
                return {
                    success: true,
                }
            }

            return {
                success: false,
                error: data.error || "Event tracking failed",
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Event tracking failed",
            }
        }
    }

    /**
     * Identify user and set properties
     */
    async identifyUser(
        distinctId: string,
        properties: Record<string, any>
    ): Promise<{ success: boolean; error?: string }> {
        try {
            const updateData = {
                $token: this.config.projectToken,
                $distinct_id: distinctId,
                $set: properties,
            }

            const response = await fetch(`${this.baseUrl}/engage`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify([updateData]),
            })

            if (!response.ok) {
                return {
                    success: false,
                    error: "Failed to identify user",
                }
            }

            const data = await response.json()

            if (data.status === 1) {
                return {
                    success: true,
                }
            }

            return {
                success: false,
                error: data.error || "User identification failed",
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "User identification failed",
            }
        }
    }

    /**
     * Increment user property
     */
    async incrementProperty(
        distinctId: string,
        property: string,
        value: number = 1
    ): Promise<{ success: boolean; error?: string }> {
        try {
            const updateData = {
                $token: this.config.projectToken,
                $distinct_id: distinctId,
                $add: {
                    [property]: value,
                },
            }

            const response = await fetch(`${this.baseUrl}/engage`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify([updateData]),
            })

            if (!response.ok) {
                return {
                    success: false,
                    error: "Failed to increment property",
                }
            }

            const data = await response.json()

            if (data.status === 1) {
                return {
                    success: true,
                }
            }

            return {
                success: false,
                error: data.error || "Property increment failed",
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Property increment failed",
            }
        }
    }

    /**
     * Create alias for user
     */
    async createAlias(
        distinctId: string,
        alias: string
    ): Promise<{ success: boolean; error?: string }> {
        try {
            const eventData = {
                event: "$create_alias",
                properties: {
                    token: this.config.projectToken,
                    distinct_id: distinctId,
                    alias,
                },
            }

            const response = await fetch(`${this.baseUrl}/track`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify([eventData]),
            })

            if (!response.ok) {
                return {
                    success: false,
                    error: "Failed to create alias",
                }
            }

            const data = await response.json()

            if (data.status === 1) {
                return {
                    success: true,
                }
            }

            return {
                success: false,
                error: data.error || "Alias creation failed",
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Alias creation failed",
            }
        }
    }
}

/**
 * Create Mixpanel provider instance
 */
export function createMixpanelProvider(config: MixpanelConfig): MixpanelProvider {
    return new MixpanelProvider(config)
}
