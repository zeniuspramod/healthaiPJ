import { getDiagnosticTenantContext } from '@healthai/database'
import type { DiagnosticTypes } from '@healthai/database'

export type QueueMessageData = {
    recipientType: 'patient' | 'lead'
    recipientId: string
    phone?: string
    email?: string
    channel: 'whatsapp' | 'sms' | 'email'
    messageType: 'transactional' | 'promotional' | 'reminder'
    subject?: string
    content: string
    priority?: number
    scheduledAt?: Date
    campaignId?: string
}

export class MessageQueueService {
    /**
     * Add message to queue
     */
    static async queueMessage(tenantId: string, data: QueueMessageData) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return db.messageQueue.create({
            data: {
                tenantId,
                ...data,
                status: 'queued',
                priority: data.priority || 5,
                scheduledAt: data.scheduledAt || new Date()
            }
        })
    }

    /**
     * Process pending messages
     */
    static async processQueue(tenantId: string, limit: number = 100) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Get messages ready to send
        const messages = await db.messageQueue.findMany({
            where: {
                tenantId,
                status: 'queued',
                scheduledAt: { lte: new Date() },
                attempts: { lt: 3 } // maxAttempts
            },
            orderBy: [
                { priority: 'desc' },
                { scheduledAt: 'asc' }
            ],
            take: limit
        })

        const results = []

        for (const message of messages) {
            try {
                // Mark as processing
                await db.messageQueue.update({
                    where: { id: message.id },
                    data: { status: 'processing' }
                })

                // Send via appropriate channel
                const result = await this.sendMessage(tenantId, message)

                if (result.success) {
                    await db.messageQueue.update({
                        where: { id: message.id },
                        data: {
                            status: 'sent',
                            sentAt: new Date(),
                            externalId: result.externalId
                        }
                    })
                } else {
                    await db.messageQueue.update({
                        where: { id: message.id },
                        data: {
                            status: 'failed',
                            failedAt: new Date(),
                            errorMessage: result.error,
                            attempts: { increment: 1 }
                        }
                    })
                }

                results.push({ messageId: message.id, success: result.success })
            } catch (error) {
                console.error(`Failed to process message ${message.id}:`, error)
                results.push({ messageId: message.id, success: false })
            }
        }

        return { processed: results.length, results }
    }

    /**
     * Send message via appropriate channel
     */
    private static async sendMessage(tenantId: string, message: any) {
        // Import messaging adapters
        const { createWhatsAppProvider } = await import('@healthai/integrations')

        switch (message.channel) {
            case 'whatsapp':
                // TODO: Get WhatsApp config for tenant
                // const provider = createWhatsAppProvider(config)
                // return provider.sendMessage(message.phone, message.content)
                console.log(`[QUEUE] WhatsApp: ${message.phone}`)
                return { success: true, externalId: `wa_${Date.now()}` }

            case 'sms':
                // TODO: Integrate SMS provider
                console.log(`[QUEUE] SMS: ${message.phone}`)
                return { success: true, externalId: `sms_${Date.now()}` }

            case 'email':
                // TODO: Integrate email provider
                console.log(`[QUEUE] Email: ${message.email}`)
                return { success: true, externalId: `email_${Date.now()}` }

            default:
                return { success: false, error: 'Unknown channel' }
        }
    }

    /**
     * Retry failed messages
     */
    static async retryFailed(tenantId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        await db.messageQueue.updateMany({
            where: {
                tenantId,
                status: 'failed',
                attempts: { lt: 3 } // maxAttempts
            },
            data: { status: 'queued' }
        })
    }

    /**
     * Get queue statistics
     */
    static async getQueueStats(tenantId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const [queued, processing, sent, failed] = await Promise.all([
            db.messageQueue.count({ where: { tenantId, status: 'queued' } }),
            db.messageQueue.count({ where: { tenantId, status: 'processing' } }),
            db.messageQueue.count({ where: { tenantId, status: 'sent' } }),
            db.messageQueue.count({ where: { tenantId, status: 'failed' } })
        ])

        return { queued, processing, sent, failed }
    }
}
