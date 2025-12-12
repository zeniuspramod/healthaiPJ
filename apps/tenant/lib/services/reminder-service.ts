import { dbConnectionManager } from '@/lib/services/database-connection-manager'

export type CreateReminderParams = {
    tenantId: string
    patientId: string
    title: string
    description?: string
    type: string
    priority?: string
    channel?: string
    recurrence?: string
    dueDate: Date
}

/**
 * Create a reminder for a patient
 * CRITICAL: ALL queries include tenantId filter regardless of deployment model
 */
export async function createReminder(params: CreateReminderParams) {
    // Get database connection for this tenant
    const connection = await dbConnectionManager.getConnection(params.tenantId)
    const prisma = connection.client

    return prisma.reminder.create({
        data: {
            ...params,
            priority: params.priority || "medium",
            channel: params.channel || "in-app",
            status: "pending",
        },
    })
}

/**
 * Get reminders for a patient
 * CRITICAL: ALL queries include tenantId filter regardless of deployment model
 */
export async function getPatientReminders(patientId: string, tenantId: string) {
    // Get database connection for this tenant
    const connection = await dbConnectionManager.getConnection(tenantId)
    const prisma = connection.client

    return prisma.reminder.findMany({
        where: {
            patientId,
            // Note: If Reminder model doesn't have tenantId, we need to join through patient
            patient: {
                tenantId, // REQUIRED: Tenant isolation via patient
            },
            status: {
                not: "dismissed",
            },
        },
        orderBy: {
            dueDate: "asc",
        },
    })
}

/**
 * Complete a reminder
 * CRITICAL: ALL queries include tenantId filter regardless of deployment model
 */
export async function completeReminder(id: string, tenantId: string) {
    // Get database connection for this tenant
    const connection = await dbConnectionManager.getConnection(tenantId)
    const prisma = connection.client

    return prisma.reminder.updateMany({
        where: { 
            id,
            // Note: If Reminder model doesn't have tenantId, we need to join through patient
            patient: {
                tenantId, // REQUIRED: Ensure reminder belongs to this tenant via patient
            },
        },
        data: {
            status: "completed",
        },
    })
}

/**
 * Dismiss a reminder
 * CRITICAL: ALL queries include tenantId filter regardless of deployment model
 */
export async function dismissReminder(id: string, tenantId: string) {
    // Get database connection for this tenant
    const connection = await dbConnectionManager.getConnection(tenantId)
    const prisma = connection.client

    return prisma.reminder.updateMany({
        where: { 
            id,
            // Note: If Reminder model doesn't have tenantId, we need to join through patient
            patient: {
                tenantId, // REQUIRED: Ensure reminder belongs to this tenant via patient
            },
        },
        data: {
            status: "dismissed",
        },
    })
}
