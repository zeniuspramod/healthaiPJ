import { ApplicationClient } from '@healthai/database'
import { getApplicationClient } from './infrastructure/shared-database-client'
import { LicenseValidationService } from './platform/license-validation-service'
import { IntegrationConfigurationService } from './integrations/integration-configuration-service'
import { createDailyProvider } from './integrations/adapters'
import { createResendProvider, createSendGridProvider } from './integrations/adapters'
import { decryptConfig } from './integrations/encryption'
import type { DailyConfig, ResendConfig, SendGridConfig } from './integrations/types'
import { generateIcs } from './utils/calendar'

/**
 * Create a telehealth session with Daily.co
 * CRITICAL: ALL queries include tenantId filter regardless of deployment model
 */
export async function createTelehealthSession(appointmentId: string, tenantId: string) {
    try {
        console.log('DEBUG: createTelehealthSession called with', appointmentId, tenantId)

        // Validate telehealth license
        const hasTelehealthLicense = await LicenseValidationService.hasFeature(tenantId, 'telehealth')
        if (!hasTelehealthLicense) {
            throw new Error('Telehealth feature is not licensed for this tenant')
        }

        // Get database connection for this tenant
        const applicationClient = getApplicationClient()

        // Get appointment details with tenant filtering
        const appointment = await applicationClient.appointment.findUnique({
            where: {
                id: appointmentId,
                tenantId, // REQUIRED: Ensure appointment belongs to this tenant
            },
            include: {
                patient: true,
                doctor: true,
            },
        })

        if (!appointment) {
            throw new Error('Appointment not found')
        }

        if (appointment.type !== 'telehealth') {
            throw new Error('Appointment is not a telehealth appointment')
        }

        // Check if session already exists with tenant filtering
        const existingSession = await applicationClient.telehealthSession.findFirst({
            where: {
                appointmentId,
                appointment: {
                    tenantId, // REQUIRED: Ensure session belongs to this tenant
                },
            },
        })

        if (existingSession) {
            return existingSession
        }

        // Get Daily.co integration using new integration service
        const dailyIntegration = await IntegrationConfigurationService.getIntegration(tenantId, 'daily.co')
        if (!dailyIntegration) {
            throw new Error('Daily.co integration not configured for this tenant')
        }

        const dailyConfig = decryptConfig(JSON.stringify(dailyIntegration.config)) as DailyConfig
        const dailyProvider = createDailyProvider(dailyConfig)

        const roomName = `telehealth-${appointmentId}-${Date.now()}`
        const expirationTime = Math.floor(new Date(appointment.appointmentDate).getTime() / 1000) + (24 * 60 * 60) // 24 hours after appointment

        const roomOptions = {
            name: roomName,
            privacy: 'private' as const,
            properties: {
                enableRecording: true,
                autoStartRecording: false,
                enableScreenshare: true,
                enableChat: true,
                maxParticipants: 10,
                exp: expirationTime,
            },
        }
        console.log('DEBUG: Creating Daily.co room with options:', JSON.stringify(roomOptions, null, 2))

        let roomResult
        try {
            roomResult = await dailyProvider.createRoom(roomOptions)
        } catch (e: any) {
            throw new Error(`Failed to create room with options: ${JSON.stringify(roomOptions)} Error: ${e.message}`)
        }

        if (!roomResult.success || !roomResult.room) {
            throw new Error(roomResult.error || 'Failed to create Daily.co room')
        }

        // Create TelehealthSession record
        const session = await applicationClient.telehealthSession.create({
            data: {
                appointmentId,
                provider: 'daily.co',
                roomId: roomResult.room.id,
                roomUrl: roomResult.room.url,
                status: 'scheduled',
            },
        })

        return session
    } catch (error) {
        console.error('Error creating telehealth session:', error)
        throw error
    }
}

/**
 * Send telehealth invitation email to patient
 * CRITICAL: ALL queries include tenantId filter regardless of deployment model
 */
export async function sendTelehealthInvitation(appointmentId: string, tenantId: string) {
    try {
        // Get database connection for this tenant
        const applicationClient = getApplicationClient()

        // Get appointment and session details with tenant filtering
        const appointment = await applicationClient.appointment.findUnique({
            where: {
                id: appointmentId,
                tenantId, // REQUIRED: Ensure appointment belongs to this tenant
            },
            include: {
                patient: true,
                doctor: true,
                telehealthSession: true,
            },
        })

        if (!appointment) {
            throw new Error('Appointment not found')
        }

        if (!appointment.telehealthSession) {
            throw new Error('Telehealth session not found')
        }

        // Get email integration using new integration service
        const emailIntegrations = await IntegrationConfigurationService.getIntegrationsByCategory(tenantId, 'email')
        if (emailIntegrations.length === 0) {
            throw new Error('Email integration not configured for this tenant')
        }

        const emailIntegration = emailIntegrations[0] // Use first available email integration
        const emailConfig = emailIntegration.config

        // Create email provider based on the integration
        let emailProvider: any
        if (emailIntegration.provider === 'resend') {
            emailProvider = createResendProvider(emailConfig as unknown as ResendConfig)
        } else if (emailIntegration.provider === 'sendgrid') {
            emailProvider = createSendGridProvider(emailConfig as unknown as SendGridConfig)
        } else {
            throw new Error(`Unsupported email provider: ${emailIntegration.provider}`)
        }

        // Format appointment date and time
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

        // Create joining link (this would be the actual app URL in production)
        const joiningLink = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/dashboard/telehealth/${appointmentId}`

        // Generate ICS file
        const icsContent = generateIcs({
            uid: `telehealth-${appointmentId}@healthai.com`,
            startTime: appointmentDate,
            endTime: new Date(appointmentDate.getTime() + (appointment.duration * 60 * 1000)),
            summary: `Telehealth Appointment with Dr. ${appointment.doctor.firstName} ${appointment.doctor.lastName}`,
            description: `Join your telehealth session here: ${joiningLink}\n\nReason: ${appointment.reasonForVisit}`,
            location: joiningLink,
            organizerName: ((emailConfig as any).fromName as string) || 'HealthAI',
            organizerEmail: (emailConfig as any).fromEmail as string,
            attendeeName: `${appointment.patient.firstName} ${appointment.patient.lastName}`,
            attendeeEmail: appointment.patient.email,
        })

        // Base64 encode ICS content
        const icsBase64 = Buffer.from(icsContent).toString('base64')

        // Create email HTML
        const emailHtml = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Telehealth Appointment</title>
</head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
    <div style="background: linear-gradient(135deg, #1E3A5F 0%, #2C5F8D 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 28px;">Telehealth Appointment</h1>
    </div>
    
    <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; border: 1px solid #e0e0e0;">
        <p style="font-size: 16px; margin-bottom: 20px;">Dear ${appointment.patient.firstName} ${appointment.patient.lastName},</p>
        
        <p style="font-size: 16px; margin-bottom: 20px;">Your telehealth appointment has been scheduled with <strong>Dr. ${appointment.doctor.firstName} ${appointment.doctor.lastName}</strong>.</p>
        
        <div style="background: white; padding: 20px; border-radius: 8px; margin: 25px 0; border-left: 4px solid #FF6B35;">
            <h2 style="color: #1E3A5F; margin-top: 0; font-size: 20px;">Appointment Details</h2>
            <p style="margin: 10px 0;"><strong>Date:</strong> ${formattedDate}</p>
            <p style="margin: 10px 0;"><strong>Time:</strong> ${formattedTime}</p>
            <p style="margin: 10px 0;"><strong>Duration:</strong> ${appointment.duration} minutes</p>
            <p style="margin: 10px 0;"><strong>Reason:</strong> ${appointment.reasonForVisit}</p>
        </div>
        
        <div style="text-align: center; margin: 30px 0;">
            <a href="${joiningLink}" style="display: inline-block; background: #FF6B35; color: white; padding: 15px 40px; text-decoration: none; border-radius: 5px; font-size: 18px; font-weight: bold; box-shadow: 0 4px 6px rgba(255, 107, 53, 0.3);">
                Join Video Session
            </a>
        </div>

        <p style="font-size: 14px; color: #666; margin-top: 30px;">If you have any questions or need to reschedule, please contact us at ${(emailConfig as any).fromEmail || 'support@hospital.com'}.</p>
        
        <p style="font-size: 14px; color: #666; margin-top: 20px;">Best regards,<br><strong>${(emailConfig as any).fromName || 'HealthAI Team'}</strong></p>
    </div>
</body>
</html>
        `

        // Send email with attachment
        const result = await emailProvider.sendEmailWithAttachments({
            to: appointment.patient.email,
            subject: `Telehealth Appointment with Dr. ${appointment.doctor.firstName} ${appointment.doctor.lastName}`,
            html: emailHtml,
            attachments: [
                {
                    filename: 'appointment.ics',
                    content: icsBase64,
                    contentType: 'text/calendar',
                },
            ],
        })

        if (!result.success) {
            throw new Error(result.error || 'Failed to send email')
        }

        return result
    } catch (error) {
        console.error('Error sending telehealth invitation:', error)
        throw error
    }
}

/**
 * Get join information for a telehealth session
 * CRITICAL: ALL queries include tenantId filter regardless of deployment model
 */
export async function getJoinInfo(appointmentId: string, userId: string, tenantId: string, userRole?: string) {
    try {
        // Get database connection for this tenant
        const applicationClient = getApplicationClient()

        // Get appointment and session with tenant filtering
        const appointment = await applicationClient.appointment.findUnique({
            where: {
                id: appointmentId,
                tenantId, // REQUIRED: Ensure appointment belongs to this tenant
            },
            include: {
                patient: true,
                doctor: true,
                telehealthSession: true,
            },
        })

        if (!appointment) {
            throw new Error('Appointment not found')
        }

        if (!appointment.telehealthSession) {
            throw new Error('Telehealth session not found')
        }

        // Verify user is authorized
        const isDoctor = appointment.doctorId === userId
        const isPatient = appointment.patient.id === userId
        const isAdmin = userRole === 'admin' || userRole === 'staff' // Allow staff too

        if (!isDoctor && !isPatient && !isAdmin) {
            throw new Error(`User is not authorized to join this session. User: ${userId}, Role: ${userRole}`)
        }

        // Get Daily.co integration using new integration service
        const dailyIntegration = await IntegrationConfigurationService.getIntegration(tenantId, 'daily.co')
        if (!dailyIntegration) {
            throw new Error('Daily.co integration not configured for this tenant')
        }

        const dailyConfig = decryptConfig(JSON.stringify(dailyIntegration.config)) as DailyConfig
        const dailyProvider = createDailyProvider(dailyConfig)

        // Generate meeting token
        let userName = `${appointment.patient.firstName} ${appointment.patient.lastName}`
        let isOwner = false
        let enableScreenshare = false
        let enableRecording = false

        if (isDoctor) {
            userName = `Dr. ${appointment.doctor.firstName} ${appointment.doctor.lastName}`
            isOwner = true
            enableScreenshare = true
            enableRecording = true
        } else if (isAdmin) {
            userName = "Staff Member"
            isOwner = true
            enableScreenshare = true
            enableRecording = true
        }

        const tokenResult = await dailyProvider.createMeetingToken(
            appointment.telehealthSession.roomId,
            {
                userName,
                isOwner,
                enableScreenshare,
                enableRecording,
            }
        )

        if (!tokenResult.success || !tokenResult.token) {
            throw new Error(tokenResult.error || 'Failed to create meeting token')
        }

        return {
            roomUrl: appointment.telehealthSession.roomUrl,
            token: tokenResult.token,
            userName,
            userRole: isDoctor ? 'doctor' : 'patient',
            appointment: {
                id: appointment.id,
                appointmentDate: appointment.appointmentDate,
                duration: appointment.duration,
                reasonForVisit: appointment.reasonForVisit,
                status: appointment.status,
                patient: appointment.patient,
                doctor: appointment.doctor,
            },
        }
    } catch (error) {
        console.error('Error getting join info:', error)
        throw error
    }
}

/**
 * End a telehealth session and fetch recording
 * CRITICAL: ALL queries include tenantId filter regardless of deployment model
 */
export async function endSession(appointmentId: string, tenantId: string) {
    try {
        // Get database connection for this tenant
        const applicationClient = getApplicationClient()

        // Get session with tenant filtering
        const session = await applicationClient.telehealthSession.findFirst({
            where: {
                appointmentId,
                appointment: {
                    tenantId, // REQUIRED: Ensure session belongs to this tenant
                },
            },
        })

        if (!session) {
            throw new Error('Telehealth session not found')
        }

        // Update session status with tenant filtering
        await applicationClient.telehealthSession.updateMany({
            where: {
                appointmentId,
                appointment: {
                    tenantId, // REQUIRED: Ensure session belongs to this tenant
                },
            },
            data: {
                status: 'completed',
                endTime: new Date(),
            },
        })

        return {
            success: true,
            message: 'Session ended successfully',
        }
    } catch (error) {
        console.error('Error ending session:', error)
        throw error
    }
}

/**
 * Fetch recording URL from Daily.co (to be called after recording is processed)
 * CRITICAL: ALL queries include tenantId filter regardless of deployment model
 */
export async function fetchRecordingUrl(appointmentId: string, tenantId: string) {
    try {
        // Get database connection for this tenant
        const applicationClient = getApplicationClient()

        const session = await applicationClient.telehealthSession.findFirst({
            where: {
                appointmentId,
                appointment: {
                    tenantId, // REQUIRED: Ensure session belongs to this tenant
                },
            },
        })

        if (!session) {
            throw new Error('Telehealth session not found')
        }

        // Get Daily.co integration using new integration service
        const dailyIntegration = await IntegrationConfigurationService.getIntegration(tenantId, 'daily.co')
        if (!dailyIntegration) {
            throw new Error('Daily.co integration not configured for this tenant')
        }

        const dailyConfig = decryptConfig(JSON.stringify(dailyIntegration.config)) as DailyConfig
        const dailyProvider = createDailyProvider(dailyConfig)

        // Not implemented in provider yet
        return null
    } catch (error) {
        console.error('Error fetching recording URL:', error)
        throw error
    }
}
