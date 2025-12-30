import type { TestConnectionResult, HealthCheckResult } from "../../types"

/**
 * Google Analytics Configuration
 */
export interface GoogleAnalyticsConfig {
    measurementId: string
    apiSecret: string
}

/**
 * Google Analytics Provider Integration
 * Track patient portal usage and engagement
 */
export class GoogleAnalyticsProvider {
    private config: GoogleAnalyticsConfig
    private baseUrl = "https://www.google-analytics.com/mp/collect"

    constructor(config: GoogleAnalyticsConfig) {
        this.config = config
    }

    /**
     * Test connection to Google Analytics
     */
    async testConnection(): Promise<TestConnectionResult> {
        const startTime = Date.now()

        try {
            // Test with validation endpoint
            const response = await fetch(
                `https://www.google-analytics.com/debug/mp/collect?measurement_id=${this.config.measurementId}&api_secret=${this.config.apiSecret}`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        client_id: "test_client_id",
                        events: [
                            {
                                name: "test_connection",
                                params: {
                                    test: true,
                                },
                            },
                        ],
                    }),
                }
            )

            const latency = Date.now() - startTime

            if (!response.ok) {
                return {
                    success: false,
                    message: "Failed to connect to Google Analytics",
                    latency,
                }
            }

            const data = await response.json()

            // Check if validation passed
            if (data.validationMessages && data.validationMessages.length > 0) {
                const errors = data.validationMessages.filter((msg: any) => msg.validationCode === "VALUE_INVALID")
                if (errors.length > 0) {
                    return {
                        success: false,
                        message: "Invalid credentials",
                        latency,
                    }
                }
            }

            return {
                success: true,
                message: "Successfully connected to Google Analytics",
                latency,
                details: {
                    measurementId: this.config.measurementId,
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
     * Health check for Google Analytics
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
        clientId: string,
        eventName: string,
        params?: Record<string, any>
    ): Promise<{ success: boolean; error?: string }> {
        try {
            const response = await fetch(
                `${this.baseUrl}?measurement_id=${this.config.measurementId}&api_secret=${this.config.apiSecret}`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        client_id: clientId,
                        events: [
                            {
                                name: eventName,
                                params: params || {},
                            },
                        ],
                    }),
                }
            )

            if (!response.ok) {
                return {
                    success: false,
                    error: "Failed to track event",
                }
            }

            return {
                success: true,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Event tracking failed",
            }
        }
    }

    /**
     * Track page view
     */
    async trackPageView(
        clientId: string,
        path: string,
        title: string,
        additionalParams?: Record<string, any>
    ): Promise<{ success: boolean; error?: string }> {
        try {
            const response = await fetch(
                `${this.baseUrl}?measurement_id=${this.config.measurementId}&api_secret=${this.config.apiSecret}`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        client_id: clientId,
                        events: [
                            {
                                name: "page_view",
                                params: {
                                    page_location: path,
                                    page_title: title,
                                    ...additionalParams,
                                },
                            },
                        ],
                    }),
                }
            )

            if (!response.ok) {
                return {
                    success: false,
                    error: "Failed to track page view",
                }
            }

            return {
                success: true,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Page view tracking failed",
            }
        }
    }

    /**
     * Track user properties
     */
    async setUserProperties(
        clientId: string,
        properties: Record<string, any>
    ): Promise<{ success: boolean; error?: string }> {
        try {
            const response = await fetch(
                `${this.baseUrl}?measurement_id=${this.config.measurementId}&api_secret=${this.config.apiSecret}`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        client_id: clientId,
                        user_properties: properties,
                        events: [
                            {
                                name: "user_properties_set",
                                params: {},
                            },
                        ],
                    }),
                }
            )

            if (!response.ok) {
                return {
                    success: false,
                    error: "Failed to set user properties",
                }
            }

            return {
                success: true,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "User properties update failed",
            }
        }
    }
}

/**
 * Create Google Analytics provider instance
 */
export function createGoogleAnalyticsProvider(config: GoogleAnalyticsConfig): GoogleAnalyticsProvider {
    return new GoogleAnalyticsProvider(config)
}
