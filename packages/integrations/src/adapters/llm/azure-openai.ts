import type { TestConnectionResult, HealthCheckResult } from "../../types"

/**
 * Azure OpenAI Configuration
 */
export interface AzureOpenAIConfig {
    endpoint: string
    apiKey: string
    deploymentName: string
    apiVersion: string
}

/**
 * Chat Message Interface
 */
export interface ChatMessage {
    role: "system" | "user" | "assistant"
    content: string
}

/**
 * Azure OpenAI Provider Integration
 * Enterprise-grade OpenAI through Azure
 */
export class AzureOpenAIProvider {
    private config: AzureOpenAIConfig

    constructor(config: AzureOpenAIConfig) {
        this.config = config
    }

    /**
     * Get base URL for deployment
     */
    private getDeploymentUrl(): string {
        return `${this.config.endpoint}/openai/deployments/${this.config.deploymentName}`
    }

    /**
     * Test connection to Azure OpenAI
     */
    async testConnection(): Promise<TestConnectionResult> {
        const startTime = Date.now()

        try {
            // Test with a simple chat completion
            const response = await fetch(
                `${this.getDeploymentUrl()}/chat/completions?api-version=${this.config.apiVersion}`,
                {
                    method: "POST",
                    headers: {
                        "api-key": this.config.apiKey,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        messages: [{ role: "user", content: "Hello" }],
                        max_tokens: 5,
                    }),
                }
            )

            const latency = Date.now() - startTime

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    message: error.error?.message || "Failed to connect to Azure OpenAI",
                    latency,
                }
            }

            const data = await response.json()

            return {
                success: true,
                message: "Successfully connected to Azure OpenAI",
                latency,
                details: {
                    deploymentName: this.config.deploymentName,
                    model: data.model,
                    apiVersion: this.config.apiVersion,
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
     * Health check for Azure OpenAI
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
     * Chat completion
     */
    async chat(
        messages: ChatMessage[],
        options?: {
            temperature?: number
            maxTokens?: number
            topP?: number
            frequencyPenalty?: number
            presencePenalty?: number
        }
    ): Promise<{ success: boolean; response?: string; usage?: any; error?: string }> {
        try {
            const response = await fetch(
                `${this.getDeploymentUrl()}/chat/completions?api-version=${this.config.apiVersion}`,
                {
                    method: "POST",
                    headers: {
                        "api-key": this.config.apiKey,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        messages,
                        temperature: options?.temperature ?? 0.7,
                        max_tokens: options?.maxTokens ?? 1000,
                        top_p: options?.topP ?? 1,
                        frequency_penalty: options?.frequencyPenalty ?? 0,
                        presence_penalty: options?.presencePenalty ?? 0,
                    }),
                }
            )

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.error?.message || "Chat completion failed",
                }
            }

            const data = await response.json()

            return {
                success: true,
                response: data.choices?.[0]?.message?.content,
                usage: data.usage,
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Chat completion failed",
            }
        }
    }

    /**
     * Generate embeddings
     */
    async createEmbedding(
        input: string | string[]
    ): Promise<{ success: boolean; embeddings?: number[][]; error?: string }> {
        try {
            const response = await fetch(
                `${this.config.endpoint}/openai/deployments/${this.config.deploymentName}/embeddings?api-version=${this.config.apiVersion}`,
                {
                    method: "POST",
                    headers: {
                        "api-key": this.config.apiKey,
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        input,
                    }),
                }
            )

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    error: error.error?.message || "Embedding creation failed",
                }
            }

            const data = await response.json()

            return {
                success: true,
                embeddings: data.data?.map((item: any) => item.embedding),
            }
        } catch (error: any) {
            return {
                success: false,
                error: error.message || "Embedding creation failed",
            }
        }
    }
}

/**
 * Create Azure OpenAI provider instance
 */
export function createAzureOpenAIProvider(config: AzureOpenAIConfig): AzureOpenAIProvider {
    return new AzureOpenAIProvider(config)
}
