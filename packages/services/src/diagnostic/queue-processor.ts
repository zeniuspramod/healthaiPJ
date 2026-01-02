import { Queue, Worker } from 'bullmq'
import { MessageQueueService } from './message-queue-service'
import { ReminderService } from './reminder-service'

// Redis connection configuration
const connection = {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT || '6379'),
    password: process.env.REDIS_PASSWORD
}

// ============================================
// MESSAGE QUEUE PROCESSOR
// ============================================

export const messageQueue = new Queue('message-delivery', { connection })

export const messageWorker = new Worker(
    'message-delivery',
    async (job) => {
        const { tenantId } = job.data
        console.log(`[MessageWorker] Processing messages for tenant: ${tenantId}`)
        return MessageQueueService.processQueue(tenantId, 100)
    },
    {
        connection,
        concurrency: 5 // Process 5 jobs concurrently
    }
)

messageWorker.on('completed', (job, result) => {
    console.log(`[MessageWorker] Job ${job.id} completed:`, result)
})

messageWorker.on('failed', (job, err) => {
    console.error(`[MessageWorker] Job ${job?.id} failed:`, err)
})

// ============================================
// REMINDER PROCESSOR
// ============================================

export const reminderQueue = new Queue('reminder-processing', { connection })

export const reminderWorker = new Worker(
    'reminder-processing',
    async (job) => {
        const { tenantId } = job.data
        console.log(`[ReminderWorker] Processing reminders for tenant: ${tenantId}`)
        return ReminderService.processPendingReminders(tenantId)
    },
    {
        connection,
        concurrency: 3
    }
)

reminderWorker.on('completed', (job) => {
    console.log(`[ReminderWorker] Job ${job.id} completed`)
})

reminderWorker.on('failed', (job, err) => {
    console.error(`[ReminderWorker] Job ${job?.id} failed:`, err)
})

// ============================================
// SETUP RECURRING JOBS
// ============================================

export async function setupRecurringJobs(tenantIds: string[]) {
    console.log('[QueueProcessor] Setting up recurring jobs for tenants:', tenantIds)

    for (const tenantId of tenantIds) {
        // Process messages every minute for each tenant
        await messageQueue.add(
            `process-messages-${tenantId}`,
            { tenantId },
            {
                repeat: {
                    pattern: '* * * * *' // Every minute
                },
                jobId: `recurring-messages-${tenantId}` // Prevent duplicates
            }
        )

        // Process reminders every 5 minutes for each tenant
        await reminderQueue.add(
            `process-reminders-${tenantId}`,
            { tenantId },
            {
                repeat: {
                    pattern: '*/5 * * * *' // Every 5 minutes
                },
                jobId: `recurring-reminders-${tenantId}`
            }
        )
    }

    console.log('[QueueProcessor] Recurring jobs setup complete')
}

// ============================================
// MANUAL JOB TRIGGERS
// ============================================

/**
 * Manually trigger message processing for a tenant
 */
export async function triggerMessageProcessing(tenantId: string) {
    return messageQueue.add(`manual-messages-${tenantId}`, { tenantId })
}

/**
 * Manually trigger reminder processing for a tenant
 */
export async function triggerReminderProcessing(tenantId: string) {
    return reminderQueue.add(`manual-reminders-${tenantId}`, { tenantId })
}

// ============================================
// QUEUE MONITORING
// ============================================

export async function getQueueMetrics() {
    const [messageWaiting, messageActive, messageFailed, reminderWaiting, reminderActive, reminderFailed] = await Promise.all([
        messageQueue.getWaitingCount(),
        messageQueue.getActiveCount(),
        messageQueue.getFailedCount(),
        reminderQueue.getWaitingCount(),
        reminderQueue.getActiveCount(),
        reminderQueue.getFailedCount()
    ])

    return {
        messages: {
            waiting: messageWaiting,
            active: messageActive,
            failed: messageFailed
        },
        reminders: {
            waiting: reminderWaiting,
            active: reminderActive,
            failed: reminderFailed
        }
    }
}

// ============================================
// GRACEFUL SHUTDOWN
// ============================================

export async function shutdownQueues() {
    console.log('[QueueProcessor] Shutting down workers...')

    await messageWorker.close()
    await reminderWorker.close()

    console.log('[QueueProcessor] Shutdown complete')
}

// Handle process termination
process.on('SIGTERM', shutdownQueues)
process.on('SIGINT', shutdownQueues)
