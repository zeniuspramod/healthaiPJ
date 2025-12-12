/**
 * Appointment Notification Service
 * Sends notifications for all appointment changes via email and preferred channel
 */

import prisma from '@/lib/db'
import { createResendProvider } from '@/lib/integrations/providers/resend'
import { createSendGridProvider } from '@/lib/integrations/providers/sendgrid'
import { createTwilioProvider } from '@/lib/integrations/providers/twilio'
import { decryptConfig } from '@/lib/integrations/encryption'
import type { ResendConfig, SendGridConfig, TwilioConfig } from '@/lib/integrations/types'

import { getBestIntegration } from '@/lib/integrations/manager'

type NotificationType = 'created' | 'updated' | 'cancelled' | 'confirmed' | 'reminder'

interface NotificationChange {
    field: string
    oldValue: any
    newValue: any
}

/**
 * Send appointment notification to patient via email and preferred channel
 */
export async function sendAppointmentNotification(
    appointmentId: string,
    tenantId: string,
    type: NotificationType = 'created',
    changes?: NotificationChange[]
) {
    try {
        // Get appointment details
        const appointment = await prisma.appointment.findUnique({
            where: { id: appointmentId },
            include: {
                patient: true,
                doctor: true,
            },
        })

        if (!appointment) {
            throw new Error('Appointment not found')
        }

        const patient = appointment.patient

        // Prepare notification content
        const content = prepareNotificationContent(type, appointment, changes)

        // Send email notification (always send)
        await sendEmailNotification(tenantId, patient.email, content.subject, content.html)

        // Send via preferred communication channel
        if (patient.preferredCommunicationMethod) {
            await sendPreferredChannelNotification(
                tenantId,
                patient.preferredCommunicationMethod,
                patient.phone,
                content.sms
            )
        }

        console.log(`Notification sent for appointment ${appointmentId} (${type})`)
        return { success: true }
    } catch (error) {
        console.error('Error sending appointment notification:', error)
        // Don't throw - we don't want notification failures to break appointment flow
        return { success: false, error }
    }
}

/**
 * Prepare notification content based on type
 */
function prepareNotificationContent(
    type: NotificationType,
    appointment: any,
    changes?: NotificationChange[]
): { subject: string; html: string; sms: string } {
    const patientName = `${appointment.patient.firstName} ${appointment.patient.lastName}`
    const doctorName = `Dr. ${appointment.doctor.firstName} ${appointment.doctor.lastName}`

    const appointmentDate = new Date(appointment.appointmentDate)
    const formattedDate = appointmentDate.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    })
    const formattedTime = appointmentDate.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
    })

    const appointmentDetails = `
        <p style="margin: 10px 0;"><strong>Date:</strong> ${formattedDate}</p>
        <p style="margin: 10px 0;"><strong>Time:</strong> ${formattedTime}</p>
        <p style="margin: 10px 0;"><strong>Duration:</strong> ${appointment.duration} minutes</p>
        <p style="margin: 10px 0;"><strong>Type:</strong> ${appointment.type.charAt(0).toUpperCase() + appointment.type.slice(1)}</p>
        <p style="margin: 10px 0;"><strong>Reason:</strong> ${appointment.reasonForVisit}</p>
    `

    switch (type) {
        case 'created':
        case 'confirmed':
            const title = type === 'created' ? 'Appointment Scheduled' : 'Appointment Confirmed'
            const message = type === 'created' ? 'scheduled' : 'confirmed'

            return {
                subject: `${title} - ${formattedDate} at ${formattedTime}`,
                html: createEmailTemplate(
                    title,
                    `Dear ${patientName},`,
                    `Your appointment has been ${message} with ${doctorName}.`,
                    appointmentDetails,
                    appointment.type === 'telehealth'
                ),
                sms: `${title}: ${doctorName} on ${formattedDate} at ${formattedTime}. Duration: ${appointment.duration}min.`
            }

        case 'updated':
            const changesText = changes
                ?.map(c => `<li>${c.field}: ${c.oldValue} → ${c.newValue}</li>`)
                .join('') || '<li>Details updated</li>'

            return {
                subject: `Appointment Updated - ${formattedDate} at ${formattedTime}`,
                html: createEmailTemplate(
                    'Appointment Updated',
                    `Dear ${patientName},`,
                    `Your appointment has been updated:`,
                    `<div style="background: #fff3cd; padding: 15px; border-radius: 5px; margin: 15px 0;">
                        <h3 style="margin-top: 0; color: #856404;">Changes Made:</h3>
                        <ul style="margin: 0; color: #856404;">${changesText}</ul>
                    </div>` + appointmentDetails,
                    appointment.type === 'telehealth'
                ),
                sms: `Appointment updated with ${doctorName}. New time: ${formattedDate} at ${formattedTime}.`
            }

        case 'cancelled':
            return {
                subject: `Appointment Cancelled - ${formattedDate}`,
                html: createEmailTemplate(
                    'Appointment Cancelled',
                    `Dear ${patientName},`,
                    `Your appointment scheduled for ${formattedDate} at ${formattedTime} with ${doctorName} has been cancelled.`,
                    `<p>If you need to reschedule, please contact us or book a new appointment through our portal.</p>`,
                    false
                ),
                sms: `Appointment cancelled: ${doctorName} on ${formattedDate} at ${formattedTime}.`
            }

        case 'reminder':
            return {
                subject: `Appointment Reminder - Tomorrow at ${formattedTime}`,
                html: createEmailTemplate(
                    'Appointment Reminder',
                    `Dear ${patientName},`,
                    `This is a reminder of your upcoming appointment with ${doctorName}.`,
                    appointmentDetails,
                    appointment.type === 'telehealth'
                ),
                sms: `Reminder: Appointment with ${doctorName} tomorrow at ${formattedTime}.`
            }

        default:
            return {
                subject: 'Appointment Notification',
                html: createEmailTemplate(
                    'Appointment Notification',
                    `Dear ${patientName},`,
                    'Your appointment status has been updated.',
                    '',
                    false
                ),
                sms: 'Your appointment status has been updated.'
            }
    }
}

/**
 * Create email HTML template
 */
function createEmailTemplate(
    title: string,
    greeting: string,
    message: string,
    details: string,
    isTelehealth: boolean
): string {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title}</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #1E3A5F 0%, #2C5F8D 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 28px;">${title}</h1>
    </div>
    
    <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0;">
        <p style="font-size: 16px; margin-bottom: 20px;">${greeting}</p>
        <p style="font-size: 16px; margin-bottom: 20px;">${message}</p>
        
        <div style="background: white; padding: 20px; border-radius: 8px; margin: 25px 0; border-left: 4px solid #FF6B35;">
            <h2 style="color: #1E3A5F; margin-top: 0; font-size: 20px;">Appointment Details</h2>
            ${details}
        </div>
        
        ${isTelehealth ? `
        <div style="background: #e7f3ff; border: 1px solid #2196F3; padding: 15px; border-radius: 5px; margin: 25px 0;">
            <p style="color: #0c5460; margin: 0;">
                <strong>📹 Telehealth Appointment</strong><br>
                You will receive a link to join your virtual consultation.
            </p>
        </div>
        ` : ''}
        
        <p style="font-size: 14px; color: #666; margin-top: 30px;">If you have any questions, please contact us.</p>
        <p style="font-size: 14px; color: #666; margin-top: 20px;">Best regards,<br><strong>HealthAI Team</strong></p>
    </div>
    
    <div style="text-align: center; padding: 20px; color: #999; font-size: 12px;">
        <p>This is an automated message. Please do not reply to this email.</p>
    </div>
</body>
</html>
    `
}

/**
 * Send email notification
 */
async function sendEmailNotification(
    tenantId: string,
    toEmail: string,
    subject: string,
    html: string
) {
    try {
        const emailIntegration = await getBestIntegration(tenantId, 'email')
        const emailConfig = decryptConfig(emailIntegration.config as string)

        let emailProvider: any
        if (emailIntegration.provider === 'resend') {
            emailProvider = createResendProvider(emailConfig as ResendConfig)
        } else if (emailIntegration.provider === 'sendgrid') {
            emailProvider = createSendGridProvider(emailConfig as SendGridConfig)
        } else {
            throw new Error(`Unsupported email provider: ${emailIntegration.provider}`)
        }

        await emailProvider.sendEmail({
            to: toEmail,
            subject,
            html,
        })
    } catch (error) {
        console.error('Failed to send email notification:', error)
    }
}

/**
 * Send notification via preferred channel (SMS, WhatsApp, etc.)
 */
async function sendPreferredChannelNotification(
    tenantId: string,
    channel: string,
    phone: string,
    message: string
) {
    try {
        if (channel === 'sms' || channel === 'phone') {
            const smsIntegration = await getBestIntegration(tenantId, 'sms')
            const smsConfig = decryptConfig(smsIntegration.config as string)

            if (smsIntegration.provider === 'twilio') {
                const twilioProvider = createTwilioProvider(smsConfig as TwilioConfig)
                await twilioProvider.sendSMS({
                    to: phone,
                    message,
                })
            }
        }
        // Add other channels (WhatsApp, etc.) as needed
    } catch (error) {
        console.error(`Failed to send ${channel} notification:`, error)
    }
}

// Keep the original function for backward compatibility
export async function sendAppointmentConfirmation(appointmentId: string, tenantId: string) {
    return sendAppointmentNotification(appointmentId, tenantId, 'confirmed')
}
