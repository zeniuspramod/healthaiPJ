import { IntegrationConfigurationService } from '@healthai/services'

/**
 * Get the best available integration for a specific category
 * Prioritizes direct assignments over inherited ones (handled by IntegrationConfigurationService)
 */
export async function getBestIntegration(tenantId: string, category: string) {
    // Get all effective integrations (merges assigned + inherited)
    const integrations = await IntegrationConfigurationService.getConfiguredIntegrations(tenantId)

    // Filter by category and active status
    // We perform a simple find because getEffectiveIntegrations already handles overrides
    const integration = integrations.find(
        (i) => i.category === category && i.status === 'active'
    )

    if (!integration) {
        throw new Error(`No active integration found for category: ${category}`)
    }

    return integration
}
