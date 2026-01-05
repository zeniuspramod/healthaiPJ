import { getDiagnosticTenantContext } from '@healthai/database'
import type { DiagnosticTypes } from '@healthai/database'

type ImagingOrderCreateData = {
    patientId: string
    referringProviderId?: string
    clinicalIndication?: string
    items: Array<{
        serviceId: string
        serviceName: string
        category: string
        price: number
    }>
    // Workflow timestamps
    checkedInAt?: Date
    queueJoinedAt?: Date
}

export class ImagingOrderService {
    /**
     * Generate imaging order number
     */
    private static generateOrderNumber(): string {
        return `IMG-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`
    }

    /**
     * Generate imaging queue token
     */
    static async generateImagingToken(tenantId: string): Promise<string> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Get today's imaging orders with tokens
        const today = new Date()
        today.setHours(0, 0, 0, 0)

        const lastOrder = await db.imagingOrder.findFirst({
            where: {
                tenantId,
                createdAt: { gte: today },
                queueToken: { not: null }
            },
            orderBy: { createdAt: 'desc' }
        })

        let nextNumber = 1
        if (lastOrder?.queueToken) {
            const match = lastOrder.queueToken.match(/I(\d+)/)
            if (match) {
                nextNumber = parseInt(match[1]) + 1
            }
        }

        return `I${nextNumber.toString().padStart(3, '0')}`
    }

    /**
     * Create a new imaging order with items
     */
    static async createOrder(tenantId: string, data: ImagingOrderCreateData) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const orderNumber = this.generateOrderNumber()
        const queueToken = await this.generateImagingToken(tenantId)

        // Calculate total amount
        const totalAmount = data.items.reduce((sum, item) => sum + item.price, 0)

        const order = await db.imagingOrder.create({
            data: {
                tenantId,
                orderNumber,
                queueToken,
                patientId: data.patientId,
                referringProviderId: data.referringProviderId,
                clinicalIndication: data.clinicalIndication || 'Walk-in imaging request',
                serviceId: data.items[0]?.serviceId || '',
                serviceName: data.items[0]?.serviceName || 'Imaging Service',
                category: data.items[0]?.category || 'imaging',
                status: 'scheduled',
                priority: 'routine',
                amount: totalAmount,
                paymentStatus: 'pending',
                // Workflow timestamps
                checkedInAt: data.checkedInAt,
                queueJoinedAt: data.queueJoinedAt,
                // Create items
                items: {
                    create: data.items.map(item => ({
                        serviceId: item.serviceId,
                        serviceName: item.serviceName,
                        category: item.category,
                        price: item.price
                    }))
                }
            },
            include: {
                items: true,
                patient: true,
                referringProvider: true
            }
        })

        return order
    }

    /**
     * Get imaging order by ID
     */
    static async getOrderById(tenantId: string, orderId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return await db.imagingOrder.findFirst({
            where: { id: orderId, tenantId },
            include: {
                items: true,
                patient: true,
                referringProvider: true
            }
        })
    }

    /**
     * Get imaging orders by patient
     */
    static async getOrdersByPatient(tenantId: string, patientId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return await db.imagingOrder.findMany({
            where: { patientId, tenantId },
            include: {
                items: true
            },
            orderBy: { createdAt: 'desc' }
        })
    }

    /**
     * Get imaging orders by status
     */
    static async getOrdersByStatus(
        tenantId: string,
        status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled'
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return await db.imagingOrder.findMany({
            where: { status, tenantId },
            include: {
                items: true,
                patient: true
            },
            orderBy: { createdAt: 'asc' }
        })
    }

    /**
     * Get active imaging queue (scheduled and in-progress orders)
     */
    static async getActiveQueue(tenantId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return await db.imagingOrder.findMany({
            where: {
                tenantId,
                status: {
                    in: ['scheduled', 'in_progress']
                }
            },
            include: {
                items: true,
                patient: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        mrn: true,
                        dateOfBirth: true,
                        gender: true,
                        phone: true
                    }
                },
                referringProvider: {
                    select: {
                        id: true,
                        name: true,
                        type: true
                    }
                }
            },
            orderBy: [
                { priority: 'desc' }, // urgent first
                { createdAt: 'asc' }  // then FIFO
            ]
        })
    }

    /**
     * Update imaging order status
     */
    static async updateOrderStatus(
        tenantId: string,
        orderId: string,
        status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled'
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const result = await db.imagingOrder.updateMany({
            where: { id: orderId, tenantId },
            data: { status }
        })

        if (result.count === 0) throw new Error('Order not found or access denied')

        return { id: orderId, status }
    }

    /**
     * Upload imaging report
     */
    static async uploadReport(
        tenantId: string,
        orderId: string,
        data: {
            findings: string
            impression: string
            radiologistId: string
            imageUrls?: string[]
            dicomUrl?: string
        }
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return await db.imagingOrder.update({
            where: { id: orderId, tenantId },
            data: {
                findings: data.findings,
                impression: data.impression,
                radiologistId: data.radiologistId,
                imageUrls: data.imageUrls,
                dicomUrl: data.dicomUrl,
                reportedAt: new Date(),
                status: 'completed'
            }
        })
    }

    /**
     * Get order with full details
     */
    static async getOrderWithDetails(tenantId: string, orderId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const order = await db.imagingOrder.findFirst({
            where: { id: orderId, tenantId },
            include: {
                items: {
                    include: {
                        service: true
                    }
                },
                patient: true,
                referringProvider: true
            }
        })

        return order
    }

    /**
     * Mark imaging as started
     */
    static async markImagingStarted(tenantId: string, orderId: string, userId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return await db.imagingOrder.update({
            where: { id: orderId, tenantId },
            data: {
                imagingStartedAt: new Date(),
                status: 'in_progress'
            }
        })
    }

    /**
     * Mark imaging as completed
     */
    static async markImagingCompleted(tenantId: string, orderId: string, userId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return await db.imagingOrder.update({
            where: { id: orderId, tenantId },
            data: {
                imagingCompletedAt: new Date()
            }
        })
    }

    /**
     * Mark report as started
     */
    static async markReportStarted(tenantId: string, orderId: string, userId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return await db.imagingOrder.update({
            where: { id: orderId, tenantId },
            data: {
                reportStartedAt: new Date()
            }
        })
    }
}
