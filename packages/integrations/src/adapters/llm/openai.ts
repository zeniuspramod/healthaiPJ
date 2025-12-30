import type { OpenAIConfig, TestConnectionResult, HealthCheckResult } from "../../types"

/**
 * OpenAI Provider Integration
 */
export class OpenAIProvider {
    private config: OpenAIConfig

    constructor(config: OpenAIConfig) {
        this.config = config
    }

    /**
     * Test connection to OpenAI API
     */
    async testConnection(): Promise<TestConnectionResult> {
        const startTime = Date.now()

        try {
            const response = await fetch("https://api.openai.com/v1/models", {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${this.config.apiKey}`,
                    ...(this.config.organizationId && { "OpenAI-Organization": this.config.organizationId }),
                },
            })

            const latency = Date.now() - startTime

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    message: error.error?.message || "Failed to connect to OpenAI",
                    latency,
                }
            }

            const data = await response.json()

            return {
                success: true,
                message: "Successfully connected to OpenAI",
                latency,
                details: {
                    modelsAvailable: data.data?.length || 0,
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
     * Health check for OpenAI API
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
     * Generate completion using OpenAI
     */
    async generateCompletion(prompt: string, options?: {
        temperature?: number
        maxTokens?: number
    }): Promise<string> {
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${this.config.apiKey}`,
                ...(this.config.organizationId && { "OpenAI-Organization": this.config.organizationId }),
            },
            body: JSON.stringify({
                model: this.config.model || "gpt-4-turbo-preview",
                messages: [{ role: "user", content: prompt }],
                temperature: options?.temperature ?? this.config.temperature ?? 0.7,
                max_tokens: options?.maxTokens ?? this.config.maxTokens ?? 1000,
            }),
        })

        if (!response.ok) {
            const error = await response.json()
            throw new Error(error.error?.message || "OpenAI API request failed")
        }

        const data = await response.json()
        return data.choices[0]?.message?.content || ""
    }
}

/**
 * Create OpenAI provider instance
 */
export function createOpenAIProvider(config: OpenAIConfig): OpenAIProvider {
    return new OpenAIProvider(config)
}
