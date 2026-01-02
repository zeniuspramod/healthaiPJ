import { getDiagnosticTenantContext } from '@healthai/database'
import { MessageQueueService } from './message-queue-service'

export class ReminderService {
    /**
     * Schedule appointment reminder
     */
    static async scheduleAppointmentReminder(
        tenantId: string,
        appointmentId: string,
        timing: '24h' | '2h' = '24h'
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const appointment = await db.appointment.findUnique({
            where: { id: appointmentId },
            include: { patient: true }
        })

        if (!appointment) throw new Error('Appointment not found')

        // Calculate when to send
        const appointmentTime = new Date(appointment.appointmentDate)
        const hoursBeforeAppointment = timing === '24h' ? 24 : 2
        const scheduledAt = new Date(appointmentTime.getTime() - (hoursBeforeAppointment * 60 * 60 * 1000))

        // Create reminder content
        const whatsappContent = `Hi ${appointment.patient.firstName}! 

Reminder: You have an appointment ${timing === '24h' ? 'tomorrow' : 'in 2 hours'}

📅 Date: ${appointmentTime.toLocaleDateString()}
🕐 Time: ${appointment.appointmentTime}
🏥 Service: ${appointment.serviceType}

Please arrive 15 minutes early.

Reply CONFIRM to confirm or CANCEL to reschedule.`

        const smsContent = `Hi ${appointment.patient.firstName}! Appointment ${timing === '24h' ? 'tomorrow' : 'in 2h'} at ${appointment.appointmentTime}. Service: ${appointment.serviceType}. Arrive 15 min early.`

        // Create scheduled reminder
        return db.scheduledReminder.create({
            data: {
                tenantId,
                patientId: appointment.patientId,
                appointmentId,
                type: 'appointment',
                title: `Appointment Reminder (${timing})`,
                channels: ['whatsapp', 'sms'],
                whatsappContent,
                smsContent,
                scheduledAt,
                status: 'pending'
            }
        })
    }

    /**
     * Schedule result ready notification
     */
    static async scheduleResultReadyNotification(
        tenantId: string,
        labOrderId: string
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const order = await db.labOrder.findUnique({
            where: { id: labOrderId },
            include: { patient: true }
        })

        if (!order) throw new Error('Lab order not found')

        const whatsappContent = `Hi ${order.patient.firstName}!

Your lab test results are ready! 🎉

📋 Order ID: ${order.orderNumber}
📅 Test Date: ${new Date(order.createdAt).toLocaleDateString()}

You can:
1️⃣ Download from patient portal
2️⃣ Collect from center
3️⃣ Reply "SEND" for WhatsApp delivery

Thank you for choosing us!`

        return db.scheduledReminder.create({
            data: {
                tenantId,
                patientId: order.patientId,
                labOrderId,
                type: 'result_ready',
                title: 'Lab Results Ready',
                channels: ['whatsapp', 'sms'],
                whatsappContent,
                smsContent: `Hi ${order.patient.firstName}! Your lab results are ready. Order: ${order.orderNumber}. Download from portal or collect from center.`,
                scheduledAt: new Date(), // Send immediately
                status: 'pending'
            }
        })
    }

    /**
     * Process pending reminders
     */
    static async processPendingReminders(tenantId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const reminders = await db.scheduledReminder.findMany({
            where: {
                tenantId,
                status: 'pending',
                scheduledAt: { lte: new Date() }
            }
        })

        for (const reminder of reminders) {
            // Get patient details
            const patient = await db.patient.findUnique({
                where: { id: reminder.patientId }
            })

            if (!patient) continue

            // Queue messages for each channel
            const deliveryStatus: any = {}

            for (const channel of reminder.channels) {
                try {
                    let content = ''
                    let subject = ''

                    if (channel === 'whatsapp') content = reminder.whatsappContent || ''
                    if (channel === 'sms') content = reminder.smsContent || ''
                    if (channel === 'email') {
                        content = reminder.emailContent || ''
                        subject = reminder.emailSubject || ''
                    }

                    await MessageQueueService.queueMessage(tenantId, {
                        recipientType: 'patient',
                        recipientId: patient.id,
                        phone: patient.phone,
                        email: patient.email || undefined,
                        channel: channel as any,
                        messageType: 'reminder',
                        subject,
                        content,
                        priority: 8 // High priority for reminders
                    })

                    deliveryStatus[channel] = 'queued'
                } catch (error) {
                    deliveryStatus[channel] = 'failed'
                }
            }

            // Update reminder status
            await db.scheduledReminder.update({
                where: { id: reminder.id },
                data: {
                    status: 'sent',
                    sentAt: new Date(),
                    deliveryStatus
                }
            })
        }
    }

    /**
     * Cancel reminder
     */
    static async cancelReminder(tenantId: string, reminderId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.scheduledReminder.update({
            where: { id: reminderId },
            data: { status: 'cancelled' }
        })
    }

    /**
     * Get reminder statistics
     */
    static async getReminderStats(tenantId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const [pending, sent, failed, cancelled] = await Promise.all([
            db.scheduledReminder.count({ where: { tenantId, status: 'pending' } }),
            db.scheduledReminder.count({ where: { tenantId, status: 'sent' } }),
            db.scheduledReminder.count({ where: { tenantId, status: 'failed' } }),
            db.scheduledReminder.count({ where: { tenantId, status: 'cancelled' } })
        ])

        return { pending, sent, failed, cancelled }
    }
}
