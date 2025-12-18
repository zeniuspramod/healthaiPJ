'use server'

import { PatientMessagingService } from '@/lib/services/patient-messaging-service'
import type { MessageThread } from '@/lib/services/patient-messaging-service'
import type { Message, MessageChannel } from '@/lib/types'

export async function getUnreadCountAction(
    patientId: string,
    tenantId: string,
    userId: string
): Promise<number> {
    return await PatientMessagingService.getUnreadCount(patientId, tenantId, userId)
}

export async function getMessageThreadsAction(
    patientId: string,
    tenantId: string,
    userId: string,
    limit: number = 20
): Promise<MessageThread[]> {
    // Serialize data to avoid "Date object" warning if any
    const threads = await PatientMessagingService.getMessageThreads(patientId, tenantId, userId, limit)
    return JSON.parse(JSON.stringify(threads))
}

export async function sendMessageAction(
    patientId: string,
    tenantId: string,
    userId: string,
    data: {
        recipientId: string
        subject?: string
        content: string
        channel?: 'in-app' | 'email' | 'sms'
        threadId?: string
    }
): Promise<Message> {
    return await PatientMessagingService.sendMessage(patientId, tenantId, userId, data)
}

export async function getAvailableProvidersAction(
    patientId: string,
    tenantId: string
): Promise<{ id: string, name: string, role: string }[]> {
    return await PatientMessagingService.getAvailableProviders(patientId, tenantId)
}
