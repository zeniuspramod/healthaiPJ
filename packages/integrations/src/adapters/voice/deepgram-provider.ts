import { createClient, DeepgramClient } from "@deepgram/sdk"
import { BaseVoiceProvider } from './base-provider'
import { ExternalAPIURLs } from '@healthai/config'
import type {
    DeepgramVoiceConfig,
    VoiceCallConfig,
    VoiceCallSession,
    VoiceProviderCapabilities,
    VoiceOption,
    AuthMethod,
    TestConnectionResult,
    HealthCheckResult
} from '../../types'

/**
 * Deepgram Voice Agent Provider
 * Implements the BaseVoiceProvider interface for Deepgram's Voice Agent API
 */
export class DeepgramVoiceProvider extends BaseVoiceProvider {
    private client: DeepgramClient
    private apiKey: string

    constructor(config: DeepgramVoiceConfig) {
        super(config)

        if (!config.apiKey) {
            throw new Error("Deepgram API Key is required")
        }

        this.apiKey = config.apiKey
        this.client = createClient(config.apiKey)
    }

    /**
     * Get API key (for backward compatibility with orchestrator)
     */
    public getApiKey(): string {
        return this.apiKey
    }

    /**
     * Get WebSocket URL for Deepgram Voice Agent API
     */
    public getAgentUrl(): string {
        return ExternalAPIURLs.deepgram.agent
    }

    /**
     * Get provider capabilities
     */
    getCapabilities(): VoiceProviderCapabilities {
        return {
            supportsStreaming: true,
            supportsInterruption: true,
            supportsFunctionCalling: true,
            supportsMultipleVoices: true,
            supportsCustomLLM: true,
            maxConcurrentCalls: 15 // Free tier limit
        }
    }

    /**
     * Initialize a voice call session
     */
    async initializeSession(callConfig: VoiceCallConfig): Promise<VoiceCallSession> {
        return {
            sessionId: this.generateSessionId(),
            websocketUrl: this.getAgentUrl(),
            metadata: {
                provider: 'deepgram',
                model: (this.config as DeepgramVoiceConfig).model || 'nova-2'
            }
        }
    }

    /**
     * Create Deepgram Settings message
     */
    createSettingsMessage(callConfig: VoiceCallConfig): any {
        const config = this.config as DeepgramVoiceConfig

        return {
            type: "Settings",
            audio: {
                input: {
                    encoding: "mulaw",
                    sample_rate: 8000,
                },
                output: {
                    encoding: "mulaw",
                    sample_rate: 8000,
                    container: "none",
                },
            },
            agent: {
                language: callConfig.language || "en",
                listen: {
                    provider: {
                        type: "deepgram",
                        model: config.model || "nova-2",
                    }
                },
                think: {
                    provider: {
                        type: config.llmProvider || "open_ai",
                        model: config.llmModel || "gpt-4o-mini",
                    },
                    prompt: callConfig.systemPrompt,
                    // Only include functions if tools are provided and not empty
                    ...(callConfig.tools && callConfig.tools.length > 0 ? { functions: callConfig.tools } : {})
                },
                speak: {
                    provider: {
                        type: "deepgram",
                        model: callConfig.voiceId,
                    }
                },
                greeting: callConfig.greeting || "Hello! How can I help you today?",
            }
        }
    }

    /**
     * Get WebSocket authentication method
     */
    getAuthMethod(): AuthMethod {
        return {
            type: 'subprotocol',
            value: ['token', this.apiKey]
        }
    }

    /**
     * Test connection to Deepgram API
     */
    async testConnection(): Promise<TestConnectionResult> {
        const startTime = Date.now()

        try {
            const response = await fetch(`${ExternalAPIURLs.deepgram.api}/projects`, {
                headers: { 'Authorization': `Token ${this.apiKey}` }
            })

            const latency = Date.now() - startTime

            if (!response.ok) {
                const error = await response.json()
                return {
                    success: false,
                    message: error.message || 'Failed to connect to Deepgram',
                    latency
                }
            }

            return {
                success: true,
                message: 'Successfully connected to Deepgram',
                latency
            }
        } catch (error: any) {
            return {
                success: false,
                message: error.message || 'Connection failed',
                latency: Date.now() - startTime
            }
        }
    }

    /**
     * Health check
     */
    async healthCheck(): Promise<HealthCheckResult> {
        const test = await this.testConnection()
        return {
            status: test.success ? 'healthy' : 'down',
            message: test.message,
            timestamp: new Date(),
            details: {
                latency: test.latency
            }
        }
    }

    /**
     * Get available voices
     */
    async getAvailableVoices(): Promise<VoiceOption[]> {
        return [
            { id: 'aura-asteria-en', name: 'Asteria', language: 'en', gender: 'female' },
            { id: 'aura-orion-en', name: 'Orion', language: 'en', gender: 'male' },
            { id: 'aura-luna-en', name: 'Luna', language: 'en', gender: 'female' },
            { id: 'aura-arcas-en', name: 'Arcas', language: 'en', gender: 'male' },
            { id: 'aura-athena-en', name: 'Athena', language: 'en', gender: 'female' },
            { id: 'aura-hera-en', name: 'Hera', language: 'en', gender: 'female' },
            { id: 'aura-zeus-en', name: 'Zeus', language: 'en', gender: 'male' }
        ]
    }

    /**
     * Validate voice model ID
     */
    public isValidVoiceModel(modelId: string): boolean {
        return modelId.startsWith("aura-")
    }

    /**
     * Generate unique session ID
     */
    private generateSessionId(): string {
        return `dg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    }
}

// ============================================
// BACKWARD COMPATIBILITY
// ============================================

/**
 * Legacy interface for backward compatibility
 * @deprecated Use DeepgramVoiceProvider instead
 */
export interface DeepgramAgentConfig {
    apiKey: string
}

/**
 * Legacy class for backward compatibility
 * @deprecated Use DeepgramVoiceProvider instead
 */
export class DeepgramAgentClient extends DeepgramVoiceProvider {
    constructor(config: DeepgramAgentConfig) {
        super({ provider: 'deepgram', apiKey: config.apiKey })
    }
}

/**
 * Legacy factory function for backward compatibility
 * @deprecated Use createDeepgramVoiceProvider instead
 */
export function createDeepgramAgentClient(apiKey: string): DeepgramAgentClient {
    return new DeepgramAgentClient({ apiKey })
}

/**
 * Create Deepgram Voice Provider instance
 */
export function createDeepgramVoiceProvider(config: DeepgramVoiceConfig): DeepgramVoiceProvider {
    return new DeepgramVoiceProvider(config)
}
