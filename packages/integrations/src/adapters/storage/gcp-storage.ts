import type { TestConnectionResult, HealthCheckResult } from "../../types"

/**
 * GCP Storage Configuration
 */
export interface GCPStorageConfig {
    projectId: string
    serviceAccountKey: string // JSON key as string
    bucketName: string
}

/**
 * GCP Storage Provider Integration
 * Google Cloud Storage for document management
 */
export class GCPStorageProvider {
    private config: GCPStorageConfig
    private accessToken: string | null = null
    private tokenExpiry: number = 0

    constructor(config: GCPStorageConfig) {
        this.config = config
    }

    /**
     * Get OAuth access token using service account
     */
    private async getAccessToken(): Promise<string> {
        // Return cached token if still valid
        if (this.accessToken && Date.now() < this.tokenExpiry) {
            return this.accessToken
        }

        try {
            const crypto = require("crypto")
            const serviceAccount = JSON.parse(this.config.serviceAccountKey)

            // Create JWT
            const now = Math.floor(Date.now() / 1000)
            const header = {
                alg: "RS256",
                typ: "JWT",
            }

            const payload = {
                iss: serviceAccount.client_email,
                scope: "https://www.googleapis.com/auth/devstorage.full_control",
                aud: "https://oauth2.googleapis.com/token",
                exp: now + 3600,
                iat: now,
            }

            const base64Url = (str: string) => {
                return Buffer.from(str).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "")
            }

            const headerEncoded = base64Url(JSON.stringify(header))
            const payloadEncoded = base64Url(JSON.stringify(payload))
            const signatureInput = `${headerEncoded}.${payloadEncoded}`

            const sign = crypto.createSign("RSA-SHA256")
            sign.update(signatureInput)
            const signature = sign.sign(serviceAccount.private_key, "base64")
            const signatureEncoded = signature.replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "")

            const jwt = `${signatureInput}.${signatureEncoded}`

            // Exchange JWT for access token
            const response = await fetch("https://oauth2.googleapis.com/token", {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded",
                },
                body: new URLSearchParams({
                    grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
                    assertion: jwt,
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
     * Test connection to GCP Storage
     */
    async testConnection(): Promise<TestConnectionResult> {
        const startTime = Date.now()

        try {
            const token = await this.getAccessToken()

            // Test with getting bucket metadata
            const response = await fetch(
                `https://storage.googleapis.com/storage/v1/b/${this.config.bucketName}`,
                {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            )

            const latency = Date.now() - startTime

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    message: error.error?.message || "Failed to connect to GCP Storage",
                    latency,
                }
            }

            const data = await response.json()

            return {
                success: true,
                message: "Successfully connected to GCP Storage",
                latency,
                details: {
                    bucketName: this.config.bucketName,
                    location: data.location,
                    storageClass: data.storageClass,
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
     * Health check for GCP Storage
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
     * Upload file to GCP Storage
     */
    async uploadFile(
        filename: string,
        file: Buffer,
        contentType: string
    ): Promise<{ success: boolean; url?: string; error?: string }> {
        try {
            const token = await this.getAccessToken()

            const response = await fetch(
                `https://storage.googleapis.com/upload/storage/v1/b/${this.config.bucketName}/o?uploadType=media&name=${encodeURIComponent(filename)}`,
                {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        "Content-Type": contentType,
                    },
                    body: file as any,
                }
            )

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.error?.message || "Upload failed",
                }
            }

            const data = await response.json()

            return {
                success: true,
                url: data.mediaLink,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Upload failed",
            }
        }
    }

    /**
     * Get signed URL for file access
     */
    async getSignedUrl(filename: string, expiresIn: number = 3600): Promise<{ success: boolean; url?: string; error?: string }> {
        try {
            const crypto = require("crypto")
            const serviceAccount = JSON.parse(this.config.serviceAccountKey)

            const expiration = Math.floor(Date.now() / 1000) + expiresIn
            const resource = `/${this.config.bucketName}/${filename}`

            const stringToSign = `GET\n\n\n${expiration}\n${resource}`

            const sign = crypto.createSign("RSA-SHA256")
            sign.update(stringToSign)
            const signature = sign.sign(serviceAccount.private_key, "base64")
            const encodedSignature = encodeURIComponent(signature)

            const url = `https://storage.googleapis.com${resource}?GoogleAccessId=${serviceAccount.client_email}&Expires=${expiration}&Signature=${encodedSignature}`

            return {
                success: true,
                url,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Signed URL generation failed",
            }
        }
    }

    /**
     * Delete file from GCP Storage
     */
    async deleteFile(filename: string): Promise<{ success: boolean; error?: string }> {
        try {
            const token = await this.getAccessToken()

            const response = await fetch(
                `https://storage.googleapis.com/storage/v1/b/${this.config.bucketName}/o/${encodeURIComponent(filename)}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            )

            if (!response.ok && response.status !== 204) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.error?.message || "Delete failed",
                }
            }

            return {
                success: true,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Delete failed",
            }
        }
    }
}

/**
 * Create GCP Storage provider instance
 */
export function createGCPStorageProvider(config: GCPStorageConfig): GCPStorageProvider {
    return new GCPStorageProvider(config)
}
