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

    static async sendAppointmentConfirmation(tenantId: string, patient: { phone: string, firstName: string }, appointment: { appointmentDate: Date, type: string, doctorName?: string }) {
        if (!patient.phone) return

        try {
            const provider = await this.getWhatsAppProvider(tenantId)
            if (!provider) return

            const appointmentTime = appointment.appointmentDate.toLocaleString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            })

            const doctorInfo = appointment.doctorName ? ` with Dr. ${appointment.doctorName}` : ''
            const message = `Hi ${patient.firstName}, your ${appointment.type} appointment${doctorInfo} is confirmed for ${appointmentTime}. Please arrive 15 minutes early.`
            
            await provider.sendMessage(patient.phone, message)
            console.log(`[COMMS] Sent appointment confirmation to ${patient.phone}`)
        } catch (e) {
            console.error("[COMMS] Failed to send appointment confirmation", e)
        }
    }

    static async sendAppointmentReminder(tenantId: string, patient: { phone: string, firstName: string }, appointment: { appointmentDate: Date, type: string, doctorName?: string }) {
        if (!patient.phone) return

        try {
            const provider = await this.getWhatsAppProvider(tenantId)
            if (!provider) return

            const appointmentTime = appointment.appointmentDate.toLocaleString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            })

            const doctorInfo = appointment.doctorName ? ` with Dr. ${appointment.doctorName}` : ''
            const message = `Reminder: ${patient.firstName}, you have a ${appointment.type} appointment${doctorInfo} tomorrow at ${appointmentTime}. Please arrive 15 minutes early.`
            
            await provider.sendMessage(patient.phone, message)
            console.log(`[COMMS] Sent appointment reminder to ${patient.phone}`)
        } catch (e) {
            console.error("[COMMS] Failed to send appointment reminder", e)
        }
    }

    static async sendAppointmentCancellation(tenantId: string, patient: { phone: string, firstName: string }, appointment: { appointmentDate: Date, type: string, doctorName?: string }) {
        if (!patient.phone) return

        try {
            const provider = await this.getWhatsAppProvider(tenantId)
            if (!provider) return

            const appointmentTime = appointment.appointmentDate.toLocaleString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            })

            const doctorInfo = appointment.doctorName ? ` with Dr. ${appointment.doctorName}` : ''
            const message = `Hi ${patient.firstName}, your ${appointment.type} appointment${doctorInfo} scheduled for ${appointmentTime} has been cancelled. Please contact us to reschedule.`
            
            await provider.sendMessage(patient.phone, message)
            console.log(`[COMMS] Sent appointment cancellation to ${patient.phone}`)
        } catch (e) {
            console.error("[COMMS] Failed to send appointment cancellation", e)
        }
    }

    static async sendTelehealthLink(tenantId: string, patient: { phone: string, firstName: string }, appointment: { appointmentDate: Date, type: string, telehealthLink?: string }) {
        if (!patient.phone || !appointment.telehealthLink) return

        try {
            const provider = await this.getWhatsAppProvider(tenantId)
            if (!provider) return

            const appointmentTime = appointment.appointmentDate.toLocaleString('en-US', {
                hour: '2-digit',
                minute: '2-digit'
            })

            const message = `Hi ${patient.firstName}, your telehealth appointment is starting at ${appointmentTime}. Join here: ${appointment.telehealthLink}`
            
            await provider.sendMessage(patient.phone, message)
            console.log(`[COMMS] Sent telehealth link to ${patient.phone}`)
        } catch (e) {
            console.error("[COMMS] Failed to send telehealth link", e)
        }
    }
}
