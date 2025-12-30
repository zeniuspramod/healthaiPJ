import type { TestConnectionResult, HealthCheckResult } from "../../types"

/**
 * AWS S3 Configuration
 */
export interface AWSS3Config {
    accessKeyId: string
    secretAccessKey: string
    region: string
    bucketName: string
}

/**
 * AWS S3 Provider Integration
 * Storage for medical records and documents
 */
export class AWSS3Provider {
    private config: AWSS3Config

    constructor(config: AWSS3Config) {
        this.config = config
    }

    /**
     * Generate AWS Signature V4
     */
    private async generateSignature(
        method: string,
        path: string,
        queryString: string,
        headers: Record<string, string>,
        payload: string
    ): Promise<string> {
        const crypto = require("crypto")
        const date = new Date()
        const dateStamp = date.toISOString().split("T")[0].replace(/-/g, "")
        const amzDate = date.toISOString().replace(/[:-]|\.\d{3}/g, "")

        // Create canonical request
        const canonicalUri = path
        const canonicalQuerystring = queryString
        const canonicalHeaders = Object.entries(headers)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([key, value]) => `${key.toLowerCase()}:${value}\n`)
            .join("")
        const signedHeaders = Object.keys(headers)
            .map((k) => k.toLowerCase())
            .sort()
            .join(";")

        const payloadHash = crypto.createHash("sha256").update(payload).digest("hex")

        const canonicalRequest = `${method}\n${canonicalUri}\n${canonicalQuerystring}\n${canonicalHeaders}\n${signedHeaders}\n${payloadHash}`

        // Create string to sign
        const algorithm = "AWS4-HMAC-SHA256"
        const credentialScope = `${dateStamp}/${this.config.region}/s3/aws4_request`
        const canonicalRequestHash = crypto.createHash("sha256").update(canonicalRequest).digest("hex")
        const stringToSign = `${algorithm}\n${amzDate}\n${credentialScope}\n${canonicalRequestHash}`

        // Calculate signature
        const kDate = crypto.createHmac("sha256", `AWS4${this.config.secretAccessKey}`).update(dateStamp).digest()
        const kRegion = crypto.createHmac("sha256", kDate).update(this.config.region).digest()
        const kService = crypto.createHmac("sha256", kRegion).update("s3").digest()
        const kSigning = crypto.createHmac("sha256", kService).update("aws4_request").digest()
        const signature = crypto.createHmac("sha256", kSigning).update(stringToSign).digest("hex")

        return `${algorithm} Credential=${this.config.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`
    }

    /**
     * Test connection to AWS S3
     */
    async testConnection(): Promise<TestConnectionResult> {
        const startTime = Date.now()

        try {
            // Test with HEAD bucket
            const endpoint = `https://${this.config.bucketName}.s3.${this.config.region}.amazonaws.com`
            const date = new Date()
            const amzDate = date.toISOString().replace(/[:-]|\.\d{3}/g, "")

            const headers = {
                "X-Amz-Date": amzDate,
                "X-Amz-Content-Sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", // Empty payload hash
                Host: `${this.config.bucketName}.s3.${this.config.region}.amazonaws.com`,
            }

            const authorization = await this.generateSignature("HEAD", "/", "", headers, "")

            const response = await fetch(endpoint, {
                method: "HEAD",
                headers: {
                    ...headers,
                    Authorization: authorization,
                },
            })

            const latency = Date.now() - startTime

            if (!response.ok) {
                return {
                    success: false,
                    message: `Failed to connect to S3 bucket: ${response.statusText}`,
                    latency,
                }
            }

            return {
                success: true,
                message: "Successfully connected to AWS S3",
                latency,
                details: {
                    bucketName: this.config.bucketName,
                    region: this.config.region,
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
     * Health check for AWS S3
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
     * Upload file to S3
     */
    async uploadFile(
        key: string,
        file: Buffer,
        contentType: string
    ): Promise<{ success: boolean; url?: string; error?: string }> {
        try {
            const endpoint = `https://${this.config.bucketName}.s3.${this.config.region}.amazonaws.com/${key}`
            const date = new Date()
            const amzDate = date.toISOString().replace(/[:-]|\.\d{3}/g, "")

            const crypto = require("crypto")
            const payloadHash = crypto.createHash("sha256").update(file).digest("hex")

            const headers = {
                "X-Amz-Date": amzDate,
                "X-Amz-Content-Sha256": payloadHash,
                "Content-Type": contentType,
                Host: `${this.config.bucketName}.s3.${this.config.region}.amazonaws.com`,
            }

            const authorization = await this.generateSignature("PUT", `/${key}`, "", headers, file.toString())

            const response = await fetch(endpoint, {
                method: "PUT",
                headers: {
                    ...headers,
                    Authorization: authorization,
                },
                body: file as any,
            })

            if (!response.ok) {
                return {
                    success: false,
                    error: `Upload failed: ${response.statusText}`,
                }
            }

            return {
                success: true,
                url: endpoint,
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
    async getSignedUrl(key: string, expiresIn: number = 3600): Promise<{ success: boolean; url?: string; error?: string }> {
        try {
            const crypto = require("crypto")
            const date = new Date()
            const dateStamp = date.toISOString().split("T")[0].replace(/-/g, "")
            const amzDate = date.toISOString().replace(/[:-]|\.\d{3}/g, "")

            const credentialScope = `${dateStamp}/${this.config.region}/s3/aws4_request`
            const credential = `${this.config.accessKeyId}/${credentialScope}`

            const queryParams = new URLSearchParams({
                "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
                "X-Amz-Credential": credential,
                "X-Amz-Date": amzDate,
                "X-Amz-Expires": expiresIn.toString(),
                "X-Amz-SignedHeaders": "host",
            })

            const canonicalRequest = `GET\n/${key}\n${queryParams.toString()}\nhost:${this.config.bucketName}.s3.${this.config.region}.amazonaws.com\n\nhost\nUNSIGNED-PAYLOAD`

            const stringToSign = `AWS4-HMAC-SHA256\n${amzDate}\n${credentialScope}\n${crypto.createHash("sha256").update(canonicalRequest).digest("hex")}`

            const kDate = crypto.createHmac("sha256", `AWS4${this.config.secretAccessKey}`).update(dateStamp).digest()
            const kRegion = crypto.createHmac("sha256", kDate).update(this.config.region).digest()
            const kService = crypto.createHmac("sha256", kRegion).update("s3").digest()
            const kSigning = crypto.createHmac("sha256", kService).update("aws4_request").digest()
            const signature = crypto.createHmac("sha256", kSigning).update(stringToSign).digest("hex")

            queryParams.append("X-Amz-Signature", signature)

            const url = `https://${this.config.bucketName}.s3.${this.config.region}.amazonaws.com/${key}?${queryParams.toString()}`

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
     * Delete file from S3
     */
    async deleteFile(key: string): Promise<{ success: boolean; error?: string }> {
        try {
            const endpoint = `https://${this.config.bucketName}.s3.${this.config.region}.amazonaws.com/${key}`
            const date = new Date()
            const amzDate = date.toISOString().replace(/[:-]|\.\d{3}/g, "")

            const headers = {
                "X-Amz-Date": amzDate,
                "X-Amz-Content-Sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
                Host: `${this.config.bucketName}.s3.${this.config.region}.amazonaws.com`,
            }

            const authorization = await this.generateSignature("DELETE", `/${key}`, "", headers, "")

            const response = await fetch(endpoint, {
                method: "DELETE",
                headers: {
                    ...headers,
                    Authorization: authorization,
                },
            })

            if (!response.ok && response.status !== 204) {
                return {
                    success: false,
                    error: `Delete failed: ${response.statusText}`,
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
 * Create AWS S3 provider instance
 */
export function createAWSS3Provider(config: AWSS3Config): AWSS3Provider {
    return new AWSS3Provider(config)
}
