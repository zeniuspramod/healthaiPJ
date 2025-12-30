import type { TestConnectionResult, HealthCheckResult } from "../../types"

/**
 * Razorpay Configuration
 */
export interface RazorpayConfig {
    keyId: string
    keySecret: string
    webhookSecret?: string
    currency: string
}

/**
 * Razorpay Provider Integration
 * Popular payment gateway in India
 */
export class RazorpayProvider {
    private config: RazorpayConfig
    private baseUrl = "https://api.razorpay.com/v1"

    constructor(config: RazorpayConfig) {
        this.config = config
    }

    /**
     * Get Basic Auth header
     */
    private getAuthHeader(): string {
        const auth = Buffer.from(`${this.config.keyId}:${this.config.keySecret}`).toString("base64")
        return `Basic ${auth}`
    }

    /**
     * Test connection to Razorpay API
     */
    async testConnection(): Promise<TestConnectionResult> {
        const startTime = Date.now()

        try {
            // Test with fetching account details
            const response = await fetch(`${this.baseUrl}/payments?count=1`, {
                method: "GET",
                headers: {
                    "Authorization": this.getAuthHeader(),
                    "Content-Type": "application/json",
                },
            })

            const latency = Date.now() - startTime

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    message: error.error?.description || "Failed to connect to Razorpay",
                    latency,
                }
            }

            return {
                success: true,
                message: "Successfully connected to Razorpay",
                latency,
                details: {
                    keyId: this.config.keyId,
                    currency: this.config.currency,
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
     * Health check for Razorpay API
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
     * Create a Razorpay order
     */
    async createOrder(
        amount: number,
        currency?: string,
        receipt?: string
    ): Promise<{ success: boolean; orderId?: string; error?: string; orderData?: any }> {
        try {
            const response = await fetch(`${this.baseUrl}/orders`, {
                method: "POST",
                headers: {
                    "Authorization": this.getAuthHeader(),
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    amount: amount * 100, // Convert to paise
                    currency: currency || this.config.currency,
                    receipt: receipt || `receipt_${Date.now()}`,
                }),
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.error?.description || "Failed to create order",
                }
            }

            const data = await response.json()

            return {
                success: true,
                orderId: data.id,
                orderData: data,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Order creation failed",
            }
        }
    }

    /**
     * Verify payment signature
     */
    verifyPaymentSignature(orderId: string, paymentId: string, signature: string): boolean {
        try {
            const crypto = require("crypto")
            const expectedSignature = crypto
                .createHmac("sha256", this.config.keySecret)
                .update(`${orderId}|${paymentId}`)
                .digest("hex")

            return expectedSignature === signature
        } catch (error) {
            console.error("Signature verification failed:", error)
            return false
        }
    }

    /**
     * Fetch payment details
     */
    async getPayment(paymentId: string): Promise<{ success: boolean; payment?: any; error?: string }> {
        try {
            const response = await fetch(`${this.baseUrl}/payments/${paymentId}`, {
                method: "GET",
                headers: {
                    "Authorization": this.getAuthHeader(),
                    "Content-Type": "application/json",
                },
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.error?.description || "Failed to fetch payment",
                }
            }

            const data = await response.json()

            return {
                success: true,
                payment: data,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Payment fetch failed",
            }
        }
    }

    /**
     * Create a refund
     */
    async createRefund(
        paymentId: string,
        amount?: number
    ): Promise<{ success: boolean; refundId?: string; error?: string }> {
        try {
            const body: any = {}
            if (amount) {
                body.amount = amount * 100 // Convert to paise
            }

            const response = await fetch(`${this.baseUrl}/payments/${paymentId}/refund`, {
                method: "POST",
                headers: {
                    "Authorization": this.getAuthHeader(),
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(body),
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.error?.description || "Failed to create refund",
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
 * Create Razorpay provider instance
 */
export function createRazorpayProvider(config: RazorpayConfig): RazorpayProvider {
    return new RazorpayProvider(config)
}
