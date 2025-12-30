import type { TestConnectionResult, HealthCheckResult } from "../../types"

/**
 * PayPal Configuration
 */
export interface PayPalConfig {
    clientId: string
    clientSecret: string
    mode: "sandbox" | "live"
}

/**
 * PayPal Provider Integration
 * Payment processing via PayPal
 */
export class PayPalProvider {
    private config: PayPalConfig
    private baseUrl: string
    private accessToken: string | null = null
    private tokenExpiry: number = 0

    constructor(config: PayPalConfig) {
        this.config = config
        this.baseUrl =
            config.mode === "sandbox"
                ? "https://api-m.sandbox.paypal.com"
                : "https://api-m.paypal.com"
    }

    /**
     * Get OAuth access token
     */
    private async getAccessToken(): Promise<string> {
        // Return cached token if still valid
        if (this.accessToken && Date.now() < this.tokenExpiry) {
            return this.accessToken
        }

        try {
            const auth = Buffer.from(`${this.config.clientId}:${this.config.clientSecret}`).toString("base64")

            const response = await fetch(`${this.baseUrl}/v1/oauth2/token`, {
                method: "POST",
                headers: {
                    Authorization: `Basic ${auth}`,
                    "Content-Type": "application/x-www-form-urlencoded",
                },
                body: "grant_type=client_credentials",
            })

            if (!response.ok) {
                throw new Error("Failed to get access token")
            }

            const data = await response.json()
            this.accessToken = data.access_token
            this.tokenExpiry = Date.now() + (data.expires_in - 60) * 1000

        } catch (error: any) {
            throw new Error(`OAuth authentication failed: ${error.message}`)
        }

        if (!this.accessToken) {
            throw new Error("Failed to retrieve access token")
        }

        return this.accessToken
    }

    /**
     * Test connection to PayPal API
     */
    async testConnection(): Promise<TestConnectionResult> {
        const startTime = Date.now()

        try {
            const token = await this.getAccessToken()

            // Test with getting account info
            const response = await fetch(`${this.baseUrl}/v1/identity/oauth2/userinfo?schema=paypalv1.1`, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            })

            const latency = Date.now() - startTime

            if (!response.ok) {
                // Even if userinfo fails, if we got a token, connection is successful
                return {
                    success: true,
                    message: "Successfully connected to PayPal",
                    latency,
                    details: {
                        mode: this.config.mode,
                    },
                }
            }

            const data = await response.json()

            return {
                success: true,
                message: "Successfully connected to PayPal",
                latency,
                details: {
                    mode: this.config.mode,
                    accountId: data.user_id,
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
     * Health check for PayPal API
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
     * Create an order
     */
    async createOrder(
        amount: number,
        currency: string = "USD",
        description?: string
    ): Promise<{ success: boolean; orderId?: string; approveLink?: string; error?: string }> {
        try {
            const token = await this.getAccessToken()

            const orderData = {
                intent: "CAPTURE",
                purchase_units: [
                    {
                        amount: {
                            currency_code: currency,
                            value: amount.toFixed(2),
                        },
                        description: description || "Payment",
                    },
                ],
                application_context: {
                    return_url: "https://example.com/return",
                    cancel_url: "https://example.com/cancel",
                },
            }

            const response = await fetch(`${this.baseUrl}/v2/checkout/orders`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(orderData),
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.message || "Failed to create order",
                }
            }

            const data = await response.json()

            const approveLink = data.links?.find((link: any) => link.rel === "approve")?.href

            return {
                success: true,
                orderId: data.id,
                approveLink,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Order creation failed",
            }
        }
    }

    /**
     * Capture an order
     */
    async captureOrder(orderId: string): Promise<{ success: boolean; captureId?: string; error?: string }> {
        try {
            const token = await this.getAccessToken()

            const response = await fetch(`${this.baseUrl}/v2/checkout/orders/${orderId}/capture`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.message || "Failed to capture order",
                }
            }

            const data = await response.json()

            return {
                success: true,
                captureId: data.purchase_units?.[0]?.payments?.captures?.[0]?.id,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Order capture failed",
            }
        }
    }

    /**
     * Get order details
     */
    async getOrder(orderId: string): Promise<{ success: boolean; order?: any; error?: string }> {
        try {
            const token = await this.getAccessToken()

            const response = await fetch(`${this.baseUrl}/v2/checkout/orders/${orderId}`, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.message || "Failed to get order",
                }
            }

            const data = await response.json()

            return {
                success: true,
                order: data,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Order retrieval failed",
            }
        }
    }

    /**
     * Create a refund
     */
    async createRefund(
        captureId: string,
        amount?: number,
        currency?: string
    ): Promise<{ success: boolean; refundId?: string; error?: string }> {
        try {
            const token = await this.getAccessToken()

            const refundData: any = {}

            if (amount && currency) {
                refundData.amount = {
                    value: amount.toFixed(2),
                    currency_code: currency,
                }
            }

            const response = await fetch(`${this.baseUrl}/v2/payments/captures/${captureId}/refund`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(refundData),
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.message || "Failed to create refund",
                }
            }

            const data = await response.json()

            return {
                success: true,
                refundId: data.id,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Refund creation failed",
            }
        }
    }
}

/**
 * Create PayPal provider instance
 */
export function createPayPalProvider(config: PayPalConfig): PayPalProvider {
    return new PayPalProvider(config)
}
