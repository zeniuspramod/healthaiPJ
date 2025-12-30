import { IntegrationConfigurationService } from './integrations/integration-configuration-service'
import { createWhatsAppProvider } from '@healthai/integrations'
import { WhatsAppConfig } from '@healthai/integrations'

export class PatientCommsService {

    private static async getWhatsAppProvider(tenantId: string) {
        const integration = await IntegrationConfigurationService.getIntegration(tenantId, 'whatsapp')
        if (integration && integration.status === 'active') {
            return createWhatsAppProvider(integration.config as unknown as WhatsAppConfig)
        }
        return null
    }

    static async sendRegistrationWelcome(tenantId: string, patient: { phone: string, firstName: string }) {
        if (!patient.phone) return

        try {
            const provider = await this.getWhatsAppProvider(tenantId)
            if (!provider) return

            const message = `Welcome to HealthAI, ${patient.firstName}! You have been successfully registered.`
            await provider.sendMessage(patient.phone, message)
            console.log(`[COMMS] Sent welcome message to ${patient.phone}`)
        } catch (e) {
            console.error("[COMMS] Failed to send welcome message", e)
        }
    }

    static async sendQueueToken(tenantId: string, patient: { phone: string, firstName: string }, token: { tokenNumber: string, station?: string }) {
        if (!patient.phone) return

        try {
            const provider = await this.getWhatsAppProvider(tenantId)
            if (!provider) return

            const message = `Your token number is *${token.tokenNumber}*. Please wait for your turn. ${token.station ? `Proceed to ${token.station} when called.` : ''}`
            await provider.sendMessage(patient.phone, message)
            console.log(`[COMMS] Sent queue token ${token.tokenNumber} to ${patient.phone}`)
        } catch (e) {
            console.error("[COMMS] Failed to send queue token", e)
        }
    }
}
