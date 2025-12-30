import type { TestConnectionResult, HealthCheckResult } from "../../types"

/**
 * NPCI Configuration
 */
export interface NPCIConfig {
    memberId: string
    apiKey: string
    certificatePath: string
    environment: "uat" | "production"
}

/**
 * NPCI Provider Integration
 * National Payments Corporation of India - Insurance claims
 */
export class NPCIProvider {
    private config: NPCIConfig
    private baseUrl: string

    constructor(config: NPCIConfig) {
        this.config = config
        this.baseUrl =
            config.environment === "uat"
                ? "https://uat.npci.org.in/api/v1"
                : "https://api.npci.org.in/api/v1"
    }

    /**
     * Get authentication headers
     */
    private getAuthHeaders(): Record<string, string> {
        return {
            "X-Member-Id": this.config.memberId,
            "X-API-Key": this.config.apiKey,
            "Content-Type": "application/json",
        }
    }

    /**
     * Test connection to NPCI API
     */
    async testConnection(): Promise<TestConnectionResult> {
        const startTime = Date.now()

        try {
            // Test with member validation endpoint
            const response = await fetch(`${this.baseUrl}/member/validate`, {
                method: "POST",
                headers: this.getAuthHeaders(),
                body: JSON.stringify({
                    memberId: this.config.memberId,
                }),
            })

            const latency = Date.now() - startTime

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    message: error.message || "Failed to connect to NPCI",
                    latency,
                }
            }

            const data = await response.json()

            return {
                success: true,
                message: "Successfully connected to NPCI",
                latency,
                details: {
                    memberId: this.config.memberId,
                    environment: this.config.environment,
                    status: data.status,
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
     * Health check for NPCI API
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
     * Submit insurance claim
     */
    async submitClaim(claimData: {
        policyNumber: string
        patientName: string
        patientId: string
        hospitalId: string
        admissionDate: string
        dischargeDate: string
        claimAmount: number
        diagnosisCode: string
        treatmentDetails: string
        documents: Array<{
            type: string
            url: string
        }>
    }): Promise<{ success: boolean; claimId?: string; trackingId?: string; error?: string }> {
        try {
            const response = await fetch(`${this.baseUrl}/claims/submit`, {
                method: "POST",
                headers: this.getAuthHeaders(),
                body: JSON.stringify({
                    memberId: this.config.memberId,
                    ...claimData,
                    submissionDate: new Date().toISOString(),
                }),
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
                trackingId: data.trackingId,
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
            const response = await fetch(`${this.baseUrl}/claims/${claimId}/status`, {
                method: "GET",
                headers: this.getAuthHeaders(),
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

    /**
     * Verify policy eligibility
     */
    async verifyPolicy(
        policyNumber: string,
        patientId: string
    ): Promise<{ success: boolean; policy?: any; error?: string }> {
        try {
            const response = await fetch(`${this.baseUrl}/policies/verify`, {
                method: "POST",
                headers: this.getAuthHeaders(),
                body: JSON.stringify({
                    policyNumber,
                    patientId,
                }),
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.message || "Policy verification failed",
                }
            }

            const data = await response.json()

            return {
                success: true,
                policy: data,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Policy verification failed",
            }
        }
    }

    /**
     * Get pre-authorization
     */
    async getPreAuthorization(
        policyNumber: string,
        estimatedAmount: number,
        treatmentType: string
    ): Promise<{ success: boolean; authorizationId?: string; approvedAmount?: number; error?: string }> {
        try {
            const response = await fetch(`${this.baseUrl}/pre-auth/request`, {
                method: "POST",
                headers: this.getAuthHeaders(),
                body: JSON.stringify({
                    policyNumber,
                    estimatedAmount,
                    treatmentType,
                    requestDate: new Date().toISOString(),
                }),
            })

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.message || "Pre-authorization request failed",
                }
            }

            const data = await response.json()

            return {
                success: true,
                authorizationId: data.authorizationId,
                approvedAmount: data.approvedAmount,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Pre-authorization request failed",
            }
        }
    }
}

/**
 * Create NPCI provider instance
 */
export function createNPCIProvider(config: NPCIConfig): NPCIProvider {
    return new NPCIProvider(config)
}
