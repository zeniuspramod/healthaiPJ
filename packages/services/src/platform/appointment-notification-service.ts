import { ApplicationClient } from '@healthai/database'
import { getApplicationClient } from '../infrastructure/shared-database-client'
import { IntegrationConfigurationService } from '../integrations/integration-configuration-service'
import { createResendProvider, createSendGridProvider } from '@healthai/integrations'
import type { ResendConfig, SendGridConfig } from '@healthai/integrations'
import { generateIcs } from '../utils/calendar'

export class AppointmentNotificationService {

    /**
     * Send appointment confirmation email to patient
     */
    static async sendAppointmentConfirmationEmail(
        appointmentId: string,
        tenantId: string
    ): Promise<{ success: boolean; error?: string }> {
        try {
            console.log(`[APPOINTMENT NOTIFICATION] Sending confirmation for appointment: ${appointmentId}`)

            // Get data
            const db = getApplicationClient()
            const appointment = await db.appointment.findUnique({
                where: { id: appointmentId, tenantId },
                include: { patient: true, doctor: true }
            })

            if (!appointment) throw new Error('Appointment not found')

            // Get email integration
            const emailIntegrations = await IntegrationConfigurationService.getIntegrationsByCategory(tenantId, 'email')
            if (emailIntegrations.length === 0) {
                console.warn('No email integration configured for tenant', tenantId)
                return { success: false, error: 'No email integration configured' }
            }

            const emailIntegration = emailIntegrations[0]
            const emailConfig = emailIntegration.config

            // Create provider
            let emailProvider: any
            if (emailIntegration.provider === 'resend') {
                emailProvider = createResendProvider(emailConfig as unknown as ResendConfig)
            } else if (emailIntegration.provider === 'sendgrid') {
                emailProvider = createSendGridProvider(emailConfig as unknown as SendGridConfig)
            } else {
                throw new Error(`Unsupported provider: ${emailIntegration.provider}`)
            }

            // Format details
            const date = new Date(appointment.appointmentDate)
            const formattedDate = date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
            const formattedTime = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })

            // Generate ICS
            const icsContent = generateIcs({
                uid: `appointment-${appointmentId}@healthai.com`,
                startTime: date,
                endTime: new Date(date.getTime() + (appointment.duration * 60000)),
                summary: `Appointment with Dr. ${appointment.doctor.firstName} ${appointment.doctor.lastName}`,
                description: `Reason: ${appointment.reasonForVisit}`,
                location: 'Medical Center',
                organizerName: (emailConfig as any).fromName || 'HealthAI',
                organizerEmail: (emailConfig as any).fromEmail,
                attendeeName: `${appointment.patient.firstName} ${appointment.patient.lastName}`,
                attendeeEmail: appointment.patient.email
            })

            const icsBase64 = Buffer.from(icsContent).toString('base64')

            // HTML Content
            const html = `
<!DOCTYPE html>
<html>
<head><style>body { font-family: sans-serif; }</style></head>
<body>
    <h2>Appointment Confirmed</h2>
    <p>Dear ${appointment.patient.firstName},</p>
    <p>Your appointment with Dr. ${appointment.doctor.firstName} ${appointment.doctor.lastName} has been confirmed.</p>
    <ul>
        <li><strong>Date:</strong> ${formattedDate}</li>
        <li><strong>Time:</strong> ${formattedTime}</li>
        <li><strong>Reason:</strong> ${appointment.reasonForVisit}</li>
    </ul>
    <p>Please arrive 15 minutes early.</p>
</body>
</html>
            `

            await emailProvider.sendEmailWithAttachments({
                to: appointment.patient.email,
                subject: `Appointment Confirmation - ${formattedDate}`,
                html,
                attachments: [{ filename: 'appointment.ics', content: icsBase64, contentType: 'text/calendar' }]
            })

            return { success: true }

        } catch (error) {
            console.error('Failed to send appointment confirmation:', error)
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
        }
    }

    /**
     * Send cancellation email
     */
    static async sendAppointmentCancellationEmail(
        appointmentId: string,
        tenantId: string,
        reason?: string
    ): Promise<{ success: boolean; error?: string }> {
        try {
            console.log(`[APPOINTMENT NOTIFICATION] Sending cancellation for: ${appointmentId}`)
            const db = getApplicationClient()
            const appointment = await db.appointment.findUnique({
                where: { id: appointmentId, tenantId },
                include: { patient: true, doctor: true }
            })

            if (!appointment) throw new Error('Appointment not found')

            const emailIntegrations = await IntegrationConfigurationService.getIntegrationsByCategory(tenantId, 'email')
            if (emailIntegrations.length === 0) return { success: false, error: 'No email integration' }

            const emailIntegration = emailIntegrations[0]
            const emailConfig = emailIntegration.config
            let emailProvider: any
            if (emailIntegration.provider === 'resend') {
                emailProvider = createResendProvider(emailConfig as unknown as ResendConfig)
            } else if (emailIntegration.provider === 'sendgrid') {
                emailProvider = createSendGridProvider(emailConfig as unknown as SendGridConfig)
            } else {
                throw new Error(`Unsupported provider: ${emailIntegration.provider}`)
            }

            const date = new Date(appointment.appointmentDate)
            const formattedDate = date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
            const formattedTime = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })

            const html = `
<!DOCTYPE html>
<html>
<head><style>body { font-family: sans-serif; }</style></head>
<body>
    <h2>Appointment Cancelled</h2>
    <p>Dear ${appointment.patient.firstName},</p>
    <p>Your appointment with Dr. ${appointment.doctor.firstName} ${appointment.doctor.lastName} on ${formattedDate} at ${formattedTime} has been cancelled.</p>
    ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
    <p>Please contact us to reschedule.</p>
</body>
</html>
            `

            await emailProvider.sendEmail({
                to: appointment.patient.email,
                subject: `Appointment Cancelled - ${formattedDate}`,
                html
            })

            return { success: true }
        } catch (error) {
            console.error('Failed to send cancellation email:', error)
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
        }
    }

    /**
     * Send update email (rescheduled)
     */
    static async sendAppointmentUpdateEmail(
        appointmentId: string,
        tenantId: string
    ): Promise<{ success: boolean; error?: string }> {
        // Reuse confirmation logic but different subject/body
        // For simplicity, implement similar logic
        try {
            console.log(`[APPOINTMENT NOTIFICATION] Sending update for: ${appointmentId}`)
            const db = getApplicationClient()
            const appointment = await db.appointment.findUnique({
                where: { id: appointmentId, tenantId },
                include: { patient: true, doctor: true }
            })
            if (!appointment) throw new Error('Appointment not found')

            const emailIntegrations = await IntegrationConfigurationService.getIntegrationsByCategory(tenantId, 'email')
            if (emailIntegrations.length === 0) return { success: false, error: 'No email integration' }
            const emailIntegration = emailIntegrations[0]
            const emailConfig = emailIntegration.config
            let emailProvider: any
            if (emailIntegration.provider === 'resend') {
                emailProvider = createResendProvider(emailConfig as unknown as ResendConfig)
            } else if (emailIntegration.provider === 'sendgrid') {
                emailProvider = createSendGridProvider(emailConfig as unknown as SendGridConfig)
            } else {
                throw new Error(`Unsupported provider: ${emailIntegration.provider}`)
            }

            const date = new Date(appointment.appointmentDate)
            const formattedDate = date.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
            const formattedTime = date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })

            // Generate ICS
            const icsContent = generateIcs({
                uid: `appointment-${appointmentId}@healthai.com`,
                startTime: date,
                endTime: new Date(date.getTime() + (appointment.duration * 60000)),
                summary: `UPDATED: Appointment with Dr. ${appointment.doctor.firstName} ${appointment.doctor.lastName}`,
                description: `Reason: ${appointment.reasonForVisit}`,
                location: 'Medical Center',
                organizerName: (emailConfig as any).fromName || 'HealthAI',
                organizerEmail: (emailConfig as any).fromEmail,
                attendeeName: `${appointment.patient.firstName} ${appointment.patient.lastName}`,
                attendeeEmail: appointment.patient.email
            })
            const icsBase64 = Buffer.from(icsContent).toString('base64')

            const html = `
<!DOCTYPE html>
<html>
<head><style>body { font-family: sans-serif; }</style></head>
<body>
    <h2>Appointment Rescheduled</h2>
    <p>Dear ${appointment.patient.firstName},</p>
    <p>Your appointment with Dr. ${appointment.doctor.firstName} ${appointment.doctor.lastName} has been rescheduled.</p>
    <ul>
        <li><strong>New Date:</strong> ${formattedDate}</li>
        <li><strong>New Time:</strong> ${formattedTime}</li>
    </ul>
</body>
</html>
            `
            await emailProvider.sendEmailWithAttachments({
                to: appointment.patient.email,
                subject: `Appointment Rescheduled - ${formattedDate}`,
                html,
                attachments: [{ filename: 'appointment.ics', content: icsBase64, contentType: 'text/calendar' }]
            })
            return { success: true }
        } catch (error) {
            console.error('Failed to send update email:', error)
            return { success: false, error: error instanceof Error ? error.message : 'Unknown error' }
        }
    }
}
