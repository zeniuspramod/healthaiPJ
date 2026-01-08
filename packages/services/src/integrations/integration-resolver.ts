import { IntegrationInheritanceService } from './integration-inheritance-service'
import { PlatformIntegrationService } from '../platform/platform-integration-service'
import { decryptConfig } from './encryption'
import {
    createResendProvider,
    createSendGridProvider,
    createAWSSESProvider,
    createTwilioProvider,
    createGupshupProvider,
} from '@healthai/integrations'
import { EmailOptions } from '@healthai/integrations'

// Interfaces not exported by package, defining locally to match structure
export interface IEmailProvider {
    sendEmail(options: EmailOptions): Promise<{ success: boolean; id?: string; error?: string }>
}

export interface ISMSProvider {
    sendSMS(to: string, message: string): Promise<{ success: boolean; id?: string; error?: string }>
}

export class IntegrationResolver {

    /**
     * Resolve the effective email provider for a tenant.
     * Use "Cascade Resolution Pattern":
     * 1. Check Tenant Integration (Own or Inherited)
     * 2. Fallback to Platform Default
     */
    static async resolveEmailProvider(tenantId: string): Promise<IEmailProvider> {
        // 1. Check Tenant Integration
        const effectiveIntegrations = await IntegrationInheritanceService.getEffectiveIntegrations(tenantId, 'email')
        const activeIntegration = effectiveIntegrations.find(i => i.integration.status === 'active')

        if (activeIntegration) {
            const config = decryptConfig(activeIntegration.integration.config as string)

            switch (activeIntegration.integration.provider) {
                case 'resend':
                    return createResendProvider(config as any)
                case 'sendgrid':
                    return createSendGridProvider(config as any)
                case 'aws-ses':
                    return createAWSSESProvider(config as any)
                default:
                    console.warn(`[IntegrationResolver] Unsupported tenant provider type: ${activeIntegration.integration.provider}, falling back to platform.`)
                // Fallthrough to platform
            }
        }

        // 2. Fallback to Platform Default
        const platformProvider = await PlatformIntegrationService.getEmailProvider()
        if (!platformProvider) {
            throw new Error('No email provider configured for platform')
        }
        return platformProvider
    }

    /**
     * Resolve the effective SMS provider for a tenant.
     */
    static async resolveSMSProvider(tenantId: string): Promise<ISMSProvider> {
        // 1. Check Tenant Integration
        const effectiveIntegrations = await IntegrationInheritanceService.getEffectiveIntegrations(tenantId, 'sms')
        const activeIntegration = effectiveIntegrations.find(i => i.integration.status === 'active')

        if (activeIntegration) {
            const config = decryptConfig(activeIntegration.integration.config as string)
            switch (activeIntegration.integration.provider) {
                case 'twilio':
                    return createTwilioProvider(config as any)
                case 'gupshup':
                    return createGupshupProvider(config as any)
                default:
                    console.warn(`[IntegrationResolver] Unsupported tenant provider type: ${activeIntegration.integration.provider}, falling back to platform.`)
            }
        }

        // 2. Fallback to Platform Default
        const integration = await PlatformIntegrationService.getIntegration('sms')
        if (integration) {
            const config = decryptConfig(integration.config as string)
            switch (integration.provider) {
                case 'twilio':
                    return createTwilioProvider(config as any)
                case 'gupshup':
                    return createGupshupProvider(config as any)
            }
        }

        throw new Error('No SMS provider configured for platform')
    }
}
