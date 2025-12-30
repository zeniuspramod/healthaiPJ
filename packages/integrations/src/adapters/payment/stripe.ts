import type { TestConnectionResult, HealthCheckResult } from "../../types"

/**
 * Stripe Configuration
 */
export interface StripeConfig {
    publishableKey: string
    secretKey: string
    webhookSecret?: string
    currency: string
}

/**
 * Stripe Provider Integration
 * Popular payment gateway globally
 */
export class StripeProvider {
    private config: StripeConfig
    private baseUrl = "https://api.stripe.com/v1"

    constructor(config: StripeConfig) {
        this.config = config
    }

    /**
     * Get Authorization header
     */
    private getAuthHeader(): string {
        return `Bearer ${this.config.secretKey}`
    }

    /**
     * Test connection to Stripe API
     */
    async testConnection(): Promise<TestConnectionResult> {
        const startTime = Date.now()

        try {
            // Test with fetching account details
            const response = await fetch(`${this.baseUrl}/account`, {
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
                    message: error.error?.message || "Failed to connect to Stripe",
                    latency,
                }
            }

            const data = await response.json()

            return {
                success: true,
                message: "Successfully connected to Stripe",
                latency,
                details: {
                    accountId: data.id,
                    country: data.country,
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
     * Health check for Stripe API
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
     * Create a payment intent
     */
    async createPaymentIntent(
        amount: number,
        currency?: string,
        metadata?: Record<string, string>
    ): Promise<{ success: boolean; paymentIntentId?: string; clientSecret?: string; error?: string }> {
        try {
            const params = new URLSearchParams({
                amount: (amount * 100).toString(), // Convert to cents
                currency: currency || this.config.currency,
                "automatic_payment_methods[enabled]": "true",
            })

            if (metadata) {
                Object.entries(metadata).forEach(([key, value]) => {
                    params.append(`metadata[${key}]`, value)
                })
            }

            const response = await fetch(`${this.baseUrl}/payment_intents`, {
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
                    error: error.error?.message || "Failed to create payment intent",
                }
            }

            const data = await response.json()

            return {
                success: true,
                paymentIntentId: data.id,
                clientSecret: data.client_secret,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Payment intent creation failed",
            }
        }
    }

    /**
     * Create a customer
     */
    async createCustomer(
        email: string,
        name?: string,
        metadata?: Record<string, string>
    ): Promise<{ success: boolean; customerId?: string; error?: string }> {
        try {
            const params = new URLSearchParams({
                email,
            })

            if (name) {
                params.append("name", name)
            }

            if (metadata) {
                Object.entries(metadata).forEach(([key, value]) => {
                    params.append(`metadata[${key}]`, value)
                })
            }

            const response = await fetch(`${this.baseUrl}/customers`, {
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
                    error: error.error?.message || "Failed to create customer",
                }
            }

            const data = await response.json()

            return {
                success: true,
                customerId: data.id,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Customer creation failed",
            }
        }
    }

    /**
     * Retrieve payment intent
     */
    async getPaymentIntent(paymentIntentId: string): Promise<{ success: boolean; paymentIntent?: any; error?: string }> {
        try {
            const response = await fetch(`${this.baseUrl}/payment_intents/${paymentIntentId}`, {
                method: "GET",
                headers: {
                    "Authorization": this.getAuthHeader(),
                },
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.error?.message || "Failed to retrieve payment intent",
                }
            }

            const data = await response.json()

            return {
                success: true,
                paymentIntent: data,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Payment intent retrieval failed",
            }
        }
    }

    /**
     * Create a refund
     */
    async createRefund(
        paymentIntentId: string,
        amount?: number
    ): Promise<{ success: boolean; refundId?: string; error?: string }> {
        try {
            const params = new URLSearchParams({
                payment_intent: paymentIntentId,
            })

            if (amount) {
                params.append("amount", (amount * 100).toString()) // Convert to cents
            }

            const response = await fetch(`${this.baseUrl}/refunds`, {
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
                    error: error.error?.message || "Failed to create refund",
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

    /**
     * Verify webhook signature
     */
    verifyWebhookSignature(payload: string, signature: string): boolean {
        if (!this.config.webhookSecret) {
            console.warn("Webhook secret not configured")
            return false
        }

        try {
            const crypto = require("crypto")
            const signedPayload = `${payload}`
            const expectedSignature = crypto
                .createHmac("sha256", this.config.webhookSecret)
                .update(signedPayload, "utf8")
                .digest("hex")

            // Stripe signature format: t=timestamp,v1=signature
            const signatureParts = signature.split(",")
            const versionedSignature = signatureParts.find((part) => part.startsWith("v1="))

            if (!versionedSignature) {
                return false
            }

            const actualSignature = versionedSignature.split("=")[1]
            return crypto.timingSafeEqual(Buffer.from(expectedSignature), Buffer.from(actualSignature))
        } catch (error) {
            console.error("Webhook signature verification failed:", error)
            return false
        }
    }
}

/**
 * Create Stripe provider instance
 */
export function createStripeProvider(config: StripeConfig): StripeProvider {
    return new StripeProvider(config)
}
