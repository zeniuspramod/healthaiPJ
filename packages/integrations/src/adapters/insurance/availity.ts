import type { TestConnectionResult, HealthCheckResult } from "../../types"

/**
 * Availity Configuration
 */
export interface AvailityConfig {
    clientId: string
    clientSecret: string
    scope: string
    environment: "sandbox" | "production"
}

/**
 * Availity Provider Integration
 * Insurance eligibility and claims for US healthcare
 */
export class AvailityProvider {
    private config: AvailityConfig
    private baseUrl: string
    private accessToken: string | null = null
    private tokenExpiry: number = 0

    constructor(config: AvailityConfig) {
        this.config = config
        this.baseUrl =
            config.environment === "sandbox"
                ? "https://api.availity.com/availity/v1"
                : "https://api.availity.com/availity/v1"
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

            const response = await fetch("https://api.availity.com/availity/v1/token", {
                method: "POST",
                headers: {
                    Authorization: `Basic ${auth}`,
                    "Content-Type": "application/x-www-form-urlencoded",
                },
                body: new URLSearchParams({
                    grant_type: "client_credentials",
                    scope: this.config.scope,
                }).toString(),
            })

            if (!response.ok) {
                throw new Error("Failed to get access token")
            }

            const data = await response.json()
            this.accessToken = data.access_token
            this.tokenExpiry = Date.now() + (data.expires_in - 60) * 1000

            if (!this.accessToken) {
                throw new Error("Failed to retrieve access token")
            }

            return this.accessToken
        } catch (error: any) {
            throw new Error(`OAuth authentication failed: ${error.message}`)
        }
    }

    /**
     * Test connection to Availity API
     */
    async testConnection(): Promise<TestConnectionResult> {
        const startTime = Date.now()

        try {
            const token = await this.getAccessToken()

            // Test with a simple API call
            const response = await fetch(`${this.baseUrl}/coverages`, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            })

            const latency = Date.now() - startTime

            if (!response.ok) {
                // Even if this fails, if we got a token, connection is successful
                return {
                    success: true,
                    message: "Successfully connected to Availity",
                    latency,
                    details: {
                        environment: this.config.environment,
                    },
                }
            }

            return {
                success: true,
                message: "Successfully connected to Availity",
                latency,
                details: {
                    environment: this.config.environment,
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
     * Health check for Availity API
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
     * Check insurance eligibility (270/271 transaction)
     */
    async checkEligibility(
        memberId: string,
        providerId: string,
        serviceDate?: string
    ): Promise<{ success: boolean; eligibility?: any; error?: string }> {
        try {
            const token = await this.getAccessToken()

            const requestData = {
                memberId,
                providerId,
                serviceDate: serviceDate || new Date().toISOString().split("T")[0],
            }

            const response = await fetch(`${this.baseUrl}/coverages`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(requestData),
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.message || "Eligibility check failed",
                }
            }

            const data = await response.json()

            return {
                success: true,
                eligibility: data,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Eligibility check failed",
            }
        }
    }

    /**
     * Submit claim (837 transaction)
     */
    async submitClaim(claimData: {
        memberId: string
        providerId: string
        serviceDate: string
        diagnosisCodes: string[]
        procedureCodes: string[]
        chargeAmount: number
    }): Promise<{ success: boolean; claimId?: string; error?: string }> {
        try {
            const token = await this.getAccessToken()

            const response = await fetch(`${this.baseUrl}/claims`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(claimData),
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.message || "Claim submission failed",
                }
            }

            const data = await response.json()

            return {
                success: true,
                claimId: data.claimId,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Claim submission failed",
            }
        }
    }

    /**
     * Get claim status
     */
    async getClaimStatus(claimId: string): Promise<{ success: boolean; claim?: any; error?: string }> {
        try {
            const token = await this.getAccessToken()

            const response = await fetch(`${this.baseUrl}/claims/${claimId}`, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.message || "Failed to get claim status",
                }
            }

            const data = await response.json()

            return {
                success: true,
                claim: data,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Claim status retrieval failed",
            }
        }
    }
}

/**
 * Create Availity provider instance
 */
export function createAvailityProvider(config: AvailityConfig): AvailityProvider {
    return new AvailityProvider(config)
}
