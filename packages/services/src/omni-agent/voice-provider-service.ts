import { getDiagnosticTenantContext } from '@healthai/database'
import { createVoiceProvider, BaseVoiceProvider } from '@healthai/integrations'
import { decryptConfig } from '../integrations/encryption'

/**
 * VoiceProviderService - Manages voice provider selection and instantiation
 * 
 * Handles getting the appropriate voice provider (Deepgram, OpenAI, etc.)
 * for a tenant based on their integration configuration
 */
export class VoiceProviderService {
    /**
     * Get voice provider for tenant
     * If providerId specified, use that specific integration
     * Otherwise, use primary voice integration or first active one
     */
    static async getProvider(
        tenantId: string,
        providerId?: string
    ): Promise<BaseVoiceProvider> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        let integration

        if (providerId) {
            // Get specific provider
            integration = await db.integration.findUnique({
                where: { id: providerId }
            })

            if (!integration || integration.tenantId !== tenantId) {
                throw new Error(`Integration not found: ${providerId}`)
            }
        } else {
            // Get primary voice provider
            integration = await db.integration.findFirst({
                where: {
                    tenantId,
                    category: 'voice',
                    status: 'active',
                    isPrimary: true
                }
            })

            // Fallback to any active voice provider
            if (!integration) {
                integration = await db.integration.findFirst({
                    where: {
                        tenantId,
                        category: 'voice',
                        status: 'active'
                    },
                    orderBy: {
                        priority: 'desc'
                    }
                })
            }
        }

        if (!integration) {
            throw new Error(`No voice provider configured for tenant ${tenantId}`)
        }

        if (integration.status !== 'active') {
            throw new Error(`Voice provider is not active: ${integration.provider}`)
        }

        // Decrypt config and create provider instance
        const config = decryptConfig(integration.config as string)

        // Create provider using factory
        return createVoiceProvider({
            ...integration,
            config
        })
    }

    /**
     * Get all available voice providers for tenant
     * Returns provider info with capabilities
     */
    static async getAvailableProviders(tenantId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const integrations = await db.integration.findMany({
            where: {
                tenantId,
                category: 'voice',
                status: 'active'
            },
            orderBy: [
                { isPrimary: 'desc' },
                { priority: 'desc' }
            ]
        })

        // Map to provider info with capabilities
        const providers = await Promise.all(
            integrations.map(async (integration) => {
                try {
                    const config = decryptConfig(integration.config as string)
                    const provider = createVoiceProvider({
                        ...integration,
                        config
                    })

                    return {
                        id: integration.id,
                        provider: integration.provider,
                        name: integration.name,
                        isPrimary: integration.isPrimary,
                        priority: integration.priority,
                        status: integration.status,
                        capabilities: provider.getCapabilities()
                    }
                } catch (error) {
                    console.error(`Failed to load provider ${integration.provider}:`, error)
                    return null
                }
            })
        )

        // Filter out failed providers
        return providers.filter(p => p !== null)
    }

    /**
     * Get provider for specific agent
     * Uses agent's voiceConfig.providerId if set, otherwise tenant's primary
     */
    static async getProviderForAgent(
        tenantId: string,
        agent: any
    ): Promise<BaseVoiceProvider> {
        // Check if agent has specific provider configured
        const voiceConfig = agent.voiceConfig as Record<string, any> | null

        if (voiceConfig?.providerId) {
            return this.getProvider(tenantId, voiceConfig.providerId)
        }

        // Use tenant's primary provider
        return this.getProvider(tenantId)
    }
}
