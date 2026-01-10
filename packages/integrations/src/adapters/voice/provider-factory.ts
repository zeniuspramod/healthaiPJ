import { BaseVoiceProvider } from './base-provider'
import { DeepgramVoiceProvider } from './deepgram-provider'
import { decryptConfig } from '@healthai/services'

/**
 * Create voice provider from integration record
 * 
 * This factory creates the appropriate provider instance based on
 * the integration's provider type (deepgram, openai-realtime, etc.)
 */
export function createVoiceProvider(integration: any): BaseVoiceProvider {
    // Decrypt config if it's a string (encrypted)
    let config = integration.config
    if (typeof config === 'string') {
        config = decryptConfig(config)
    }

    // Add provider type to config
    const providerConfig = {
        provider: integration.provider,
        ...config
    }

    // Create provider based on type
    switch (integration.provider) {
        case 'deepgram':
            return new DeepgramVoiceProvider(providerConfig)

        // Future providers
        case 'openai-realtime':
            throw new Error('OpenAI Realtime provider not yet implemented')

        case 'google-realtime':
            throw new Error('Google Realtime provider not yet implemented')

        case 'exotel':
            throw new Error('Exotel provider not yet implemented')

        default:
            throw new Error(`Unsupported voice provider: ${integration.provider}`)
    }
}
