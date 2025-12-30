import { ManagementClient, ManagementTypes } from '@healthai/database'
import { getManagementClient } from '../infrastructure/shared-database-client'
import { encryptConfig, decryptConfig } from '../integrations/encryption'
import {
    createResendProvider,
    createSendGridProvider,
    createAWSSESProvider,
    createTwilioProvider,
    createGupshupProvider,
    createStripeProvider,
    createMixpanelProvider,
    createGoogleAnalyticsProvider,
    type TestConnectionResult,
    type HealthCheckResult,
    type EmailOptions
} from '@healthai/integrations'

/**
 * Platform Integration Service
 * Manages integrations used by the platform itself (not tenants)
 */
export class PlatformIntegrationService {
    /**
     * Get active integration by category
     */
    static async getIntegration(category: string): Promise<ManagementTypes.PlatformIntegration | null> {
        const managementClient = getManagementClient()

        return await managementClient.platformIntegration.findFirst({
            where: {
                category,
                status: 'active',
                isPrimary: true
            },
            orderBy: {
                priority: 'desc'
            }
        })
    }

    /**
     * Get all integrations by category
     */
    static async getIntegrationsByCategory(category: string): Promise<ManagementTypes.PlatformIntegration[]> {
        const managementClient = getManagementClient()

        return await managementClient.platformIntegration.findMany({
            where: { category },
            orderBy: [
                { isPrimary: 'desc' },
                { priority: 'desc' },
                { createdAt: 'desc' }
            ]
        })
    }

    /**
     * Get email provider
     */
    static async getEmailProvider() {
        const integration = await this.getIntegration('email')
        if (!integration) return null

        const config = decryptConfig(integration.config as string)

        switch (integration.provider) {
            case 'resend':
                return createResendProvider(config as any)
            case 'sendgrid':
                return createSendGridProvider(config as any)
            case 'aws-ses':
                return createAWSSESProvider(config as any)
            default:
                throw new Error(`Unsupported email provider: ${integration.provider}`)
        }
    }

    /**
     * Send platform email
     */
    static async sendEmail(options: EmailOptions) {
        const provider = await this.getEmailProvider()

        if (!provider) {
            throw new Error('No email provider configured for platform')
        }

        return await provider.sendEmail(options)
    }

    /**
     * Configure new integration
     */
    static async configureIntegration(
        provider: string,
        category: string,
        config: Record<string, any>,
        createdBy: string,
        options?: {
            name?: string
            isPrimary?: boolean
            priority?: number
        }
    ): Promise<ManagementTypes.PlatformIntegration> {
        const managementClient = getManagementClient()

        // Encrypt config
        const encryptedConfig = encryptConfig(config)

        // If setting as primary, deactivate existing primary
        if (options?.isPrimary !== false) {
            await managementClient.platformIntegration.updateMany({
                where: {
                    category,
                    isPrimary: true
                },
                data: {
                    isPrimary: false
                }
            })
        }

        // Create new integration
        return await managementClient.platformIntegration.create({
            data: {
                name: options?.name || `Platform ${category} - ${provider}`,
                provider,
                category,
                status: 'inactive', // Start inactive, activate after testing
                isPrimary: options?.isPrimary !== false,
                priority: options?.priority || 100,
                config: encryptedConfig,
                createdBy
            }
        })
    }

    /**
     * Update integration configuration
     */
    static async updateIntegrationConfig(
        integrationId: string,
        config: Record<string, any>
    ): Promise<ManagementTypes.PlatformIntegration> {
        const managementClient = getManagementClient()

        const encryptedConfig = encryptConfig(config)

        return await managementClient.platformIntegration.update({
            where: { id: integrationId },
            data: {
                config: encryptedConfig,
                updatedAt: new Date()
            }
        })
    }

    /**
     * Test integration connection
     */
    static async testConnection(integrationId: string): Promise<TestConnectionResult> {
        const managementClient = getManagementClient()

        const integration = await managementClient.platformIntegration.findUnique({
            where: { id: integrationId }
        })

        if (!integration) {
            throw new Error('Integration not found')
        }

        const config = decryptConfig(integration.config as string)

        // Create provider and test
        let provider: any

        switch (integration.provider) {
            case 'resend':
                provider = createResendProvider(config as any)
                break
            case 'sendgrid':
                provider = createSendGridProvider(config as any)
                break
            case 'aws-ses':
                provider = createAWSSESProvider(config as any)
                break
            case 'twilio':
                provider = createTwilioProvider(config as any)
                break
            case 'gupshup':
                provider = createGupshupProvider(config as any)
                break
            case 'stripe':
                provider = createStripeProvider(config as any)
                break
            case 'mixpanel':
                provider = createMixpanelProvider(config as any)
                break
            case 'google-analytics':
                provider = createGoogleAnalyticsProvider(config as any)
                break
            default:
                throw new Error(`Unsupported provider: ${integration.provider}`)
        }

        const result = await provider.testConnection()

        // Update last health check
        await managementClient.platformIntegration.update({
            where: { id: integrationId },
            data: {
                lastHealthCheck: new Date(),
                healthStatus: result.success ? 'healthy' : 'down'
            }
        })

        return result
    }

    /**
     * Update integration status
     */
    static async updateStatus(
        integrationId: string,
        status: 'active' | 'inactive'
    ): Promise<ManagementTypes.PlatformIntegration> {
        const managementClient = getManagementClient()

        return await managementClient.platformIntegration.update({
            where: { id: integrationId },
            data: { status }
        })
    }

    /**
     * Set integration as primary
     */
    static async setPrimary(integrationId: string): Promise<ManagementTypes.PlatformIntegration> {
        const managementClient = getManagementClient()

        const integration = await managementClient.platformIntegration.findUnique({
            where: { id: integrationId }
        })

        if (!integration) {
            throw new Error('Integration not found')
        }

        // Deactivate other primary integrations in same category
        await managementClient.platformIntegration.updateMany({
            where: {
                category: integration.category,
                isPrimary: true,
                id: { not: integrationId }
            },
            data: {
                isPrimary: false
            }
        })

        // Set this as primary
        return await managementClient.platformIntegration.update({
            where: { id: integrationId },
            data: { isPrimary: true }
        })
    }

    /**
     * Delete integration
     */
    static async deleteIntegration(integrationId: string): Promise<void> {
        const managementClient = getManagementClient()

        await managementClient.platformIntegration.delete({
            where: { id: integrationId }
        })
    }

    /**
     * Get integration statistics
     */
    static async getStatistics() {
        const managementClient = getManagementClient()

        const integrations = await managementClient.platformIntegration.findMany()

        const byCategory = integrations.reduce((acc, integration) => {
            if (!acc[integration.category]) {
                acc[integration.category] = {
                    total: 0,
                    active: 0,
                    inactive: 0
                }
            }
            acc[integration.category].total++
            if (integration.status === 'active') {
                acc[integration.category].active++
            } else {
                acc[integration.category].inactive++
            }
            return acc
        }, {} as Record<string, { total: number; active: number; inactive: number }>)

        return {
            total: integrations.length,
            active: integrations.filter(i => i.status === 'active').length,
            inactive: integrations.filter(i => i.status === 'inactive').length,
            byCategory
        }
    }
}
