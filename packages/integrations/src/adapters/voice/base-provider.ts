import type {
    VoiceProviderConfig,
    VoiceCallConfig,
    VoiceCallSession,
    VoiceProviderCapabilities,
    VoiceOption,
    AuthMethod,
    TestConnectionResult,
    HealthCheckResult
} from '../../types'

/**
 * Base abstract class for all voice providers
 * Provides a common interface for Deepgram, OpenAI Realtime, Google Realtime, Exotel, etc.
 */
export abstract class BaseVoiceProvider {
    protected config: VoiceProviderConfig

    constructor(config: VoiceProviderConfig) {
        this.config = config
    }

    /**
     * Get provider capabilities
     */
    abstract getCapabilities(): VoiceProviderCapabilities

    /**
     * Initialize a voice call session
     * Returns WebSocket URL and auth details
     */
    abstract initializeSession(
        callConfig: VoiceCallConfig
    ): Promise<VoiceCallSession>

    /**
     * Create provider-specific settings/configuration message
     * This is sent to the provider's WebSocket after connection
     */
    abstract createSettingsMessage(
        callConfig: VoiceCallConfig
    ): any

    /**
     * Get WebSocket authentication method
     * Returns either headers or subprotocols for WebSocket connection
     */
    abstract getAuthMethod(): AuthMethod

    /**
     * Test connection to provider
     */
    abstract testConnection(): Promise<TestConnectionResult>

    /**
     * Health check
     */
    abstract healthCheck(): Promise<HealthCheckResult>

    /**
     * Get available voices for this provider
     */
    abstract getAvailableVoices(): Promise<VoiceOption[]>

    /**
     * Get provider name
     */
    getProviderName(): string {
        return this.config.provider
    }
}
