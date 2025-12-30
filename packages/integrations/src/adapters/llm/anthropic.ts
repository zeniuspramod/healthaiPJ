import type { AnthropicConfig, TestConnectionResult, HealthCheckResult } from "../../types"

/**
 * Anthropic Claude Provider Integration
 */
export class AnthropicProvider {
    private config: AnthropicConfig

    constructor(config: AnthropicConfig) {
        this.config = config
    }

    /**
     * Test connection to Anthropic API
     */
    async testConnection(): Promise<TestConnectionResult> {
        const startTime = Date.now()

        try {
            // Test with a minimal message request
            const response = await fetch("https://api.anthropic.com/v1/messages", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-api-key": this.config.apiKey,
                    "anthropic-version": "2023-06-01",
                },
                body: JSON.stringify({
                    model: this.config.model || "claude-3-sonnet-20240229",
                    max_tokens: 10,
                    messages: [{ role: "user", content: "Hi" }],
                }),
            })

            const latency = Date.now() - startTime

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    message: error.error?.message || "Failed to connect to Anthropic",
                    latency,
                }
            }

            const data = await response.json()

            return {
                success: true,
                message: "Successfully connected to Anthropic",
                latency,
                details: {
                    model: data.model,
                    usage: data.usage,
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
     * Health check for Anthropic API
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
     * Generate completion using Claude
     */
    async generateCompletion(prompt: string, options?: {
        maxTokens?: number
        temperature?: number
        systemPrompt?: string
    }): Promise<string> {
        const messages: any[] = [{ role: "user", content: prompt }]

        const response = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-api-key": this.config.apiKey,
                "anthropic-version": "2023-06-01",
            },
            body: JSON.stringify({
                model: this.config.model || "claude-3-sonnet-20240229",
                max_tokens: options?.maxTokens ?? this.config.maxTokens ?? 1000,
                temperature: options?.temperature ?? 1.0,
                ...(options?.systemPrompt && { system: options.systemPrompt }),
                messages,
            }),
        })

        if (!response.ok) {
            const error = await response.json()
            throw new Error(error.error?.message || "Anthropic API request failed")
        }

        const data = await response.json()
        return data.content[0]?.text || ""
    }

    /**
     * Stream completion using Claude
     */
    async *streamCompletion(prompt: string, options?: {
        maxTokens?: number
        temperature?: number
        systemPrompt?: string
    }): AsyncGenerator<string> {
        const messages: any[] = [{ role: "user", content: prompt }]

        const response = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-api-key": this.config.apiKey,
                "anthropic-version": "2023-06-01",
            },
            body: JSON.stringify({
                model: this.config.model || "claude-3-sonnet-20240229",
                max_tokens: options?.maxTokens ?? this.config.maxTokens ?? 1000,
                temperature: options?.temperature ?? 1.0,
                ...(options?.systemPrompt && { system: options.systemPrompt }),
                messages,
                stream: true,
            }),
        })

        if (!response.ok) {
            const error = await response.json()
            throw new Error(error.error?.message || "Anthropic API request failed")
        }

        const reader = response.body?.getReader()
        if (!reader) throw new Error("No response body")

        const decoder = new TextDecoder()
        let buffer = ""

        while (true) {
            const { done, value } = await reader.read()
            if (done) break

            buffer += decoder.decode(value, { stream: true })
            const lines = buffer.split("\n")
            buffer = lines.pop() || ""

            for (const line of lines) {
                if (line.startsWith("data: ")) {
                    const data = line.slice(6)
                    if (data === "[DONE]") return

                    try {
                        const parsed = JSON.parse(data)
                        if (parsed.type === "content_block_delta" && parsed.delta?.text) {
                            yield parsed.delta.text
                        }
                    } catch (e) {
                        // Skip invalid JSON
                    }
                }
            }
        }
    }
}

/**
 * Create Anthropic provider instance
 */
export function createAnthropicProvider(config: AnthropicConfig): AnthropicProvider {
    return new AnthropicProvider(config)
}
