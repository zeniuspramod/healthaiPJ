import type { GeminiConfig, TestConnectionResult, HealthCheckResult } from "../../types"

/**
 * Google Gemini Provider Integration
 */
export class GeminiProvider {
    private config: GeminiConfig

    constructor(config: GeminiConfig) {
        this.config = config
    }

    /**
     * Test connection to Gemini API
     */
    async testConnection(): Promise<TestConnectionResult> {
        const startTime = Date.now()

        try {
            const model = this.config.model || "gemini-1.5-flash"
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${this.config.apiKey}`

            const response = await fetch(url, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    contents: [{
                        parts: [{ text: "Hi" }]
                    }],
                    generationConfig: {
                        maxOutputTokens: 10,
                    },
                }),
            })

            const latency = Date.now() - startTime

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    message: error.error?.message || "Failed to connect to Gemini",
                    latency,
                }
            }

            const data = await response.json()

            return {
                success: true,
                message: "Successfully connected to Google Gemini",
                latency,
                details: {
                    model: model,
                    candidates: data.candidates?.length || 0,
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
     * Health check for Gemini API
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
     * Generate content using Gemini
     */
    async generateContent(prompt: string, options?: {
        maxTokens?: number
        temperature?: number
    }): Promise<string> {
        const model = this.config.model || "gemini-1.5-flash"
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${this.config.apiKey}`

        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                contents: [{
                    parts: [{ text: prompt }]
                }],
                generationConfig: {
                    maxOutputTokens: options?.maxTokens ?? 1000,
                    temperature: options?.temperature ?? 0.7,
                },
            }),
        })

        if (!response.ok) {
            const error = await response.json()
            throw new Error(error.error?.message || "Gemini API request failed")
        }

        const data = await response.json()
        return data.candidates?.[0]?.content?.parts?.[0]?.text || ""
    }
}

/**
 * Create Gemini provider instance
 */
export function createGeminiProvider(config: GeminiConfig): GeminiProvider {
    return new GeminiProvider(config)
}
