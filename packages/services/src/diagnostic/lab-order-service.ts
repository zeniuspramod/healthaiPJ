import { getDiagnosticTenantContext } from '@healthai/database'
import type { DiagnosticTypes } from '@healthai/database'

type LabOrderCreateData = {
    patientId: string
    sourceType: 'walk_in' | 'home_collection' | 'hospital_referral' | 'corporate'
    collectionMode: 'walk_in' | 'home_collection'
    items: Array<{
        itemType: 'test' | 'package'
        testId?: string
        packageId?: string
        name: string
        price: number
    }>
    referringProviderId?: string
    collectionAddress?: string
    collectionDate?: Date
    collectionTimeSlot?: string
}

export class LabOrderService {
    /**
     * Create a new lab order
     */
    static async createOrder(tenantId: string, data: LabOrderCreateData) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Generate order number
        const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`

        // Calculate totals
        const totalAmount = data.items.reduce((sum, item) => sum + item.price, 0)
        const gstAmount = totalAmount * 0.05 // 5% GST
        const netAmount = totalAmount + gstAmount

        const order = await db.labOrder.create({
            data: {
                tenantId,
                orderNumber,
                patientId: data.patientId,
                sourceType: data.sourceType,
                collectionMode: data.collectionMode,
                collectionAddress: data.collectionAddress,
                collectionDate: data.collectionDate,
                collectionTimeSlot: data.collectionTimeSlot,
                referringProviderId: data.referringProviderId,
                status: 'pending',
                totalAmount,
                gstAmount,
                netAmount,
                paymentStatus: 'pending',
                items: {
                    create: data.items.map(item => ({
                        itemType: item.itemType,
                        testId: item.testId,
                        packageId: item.packageId,
                        name: item.name,
                        price: item.price
                    }))
                }
            },
            include: {
                items: true,
                patient: true
            }
        })

        return order
    }

    /**
     * Generate barcode for sample tracking
     */
    static async generateBarcode(orderId: string) {
        // Get order to find tenantId
        // In production, pass tenantId explicitly
        const barcode = `BC-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`

        return barcode
    }

    /**
     * Create sample tracking record
     */
    static async createSampleTracking(tenantId: string, data: {
        orderId: string
        sampleType: string
        containerType?: string
    }) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const barcode = await this.generateBarcode(data.orderId)

        const sample = await db.sampleTracking.create({
            data: {
                tenantId,
                orderId: data.orderId,
                barcodeNumber: barcode,
                sampleType: data.sampleType,
                containerType: data.containerType,
                status: 'collected',
                collectedAt: new Date()
            }
        })

        return sample
    }

    /**
     * Update sample status in lifecycle
     */
    static async updateSampleStatus(
        tenantId: string,
        sampleId: string,
        status: 'collected' | 'received' | 'rejected' | 'processed',
        metadata?: {
            collectedBy?: string
            receivedBy?: string
            processedBy?: string
            rejectionReason?: string
            temperature?: number
        }
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const updateData: any = { status }

        if (status === 'collected' && metadata?.collectedBy) {
            updateData.collectedAt = new Date()
            updateData.collectedBy = metadata.collectedBy
        }

        if (status === 'received' && metadata?.receivedBy) {
            updateData.receivedAt = new Date()
            updateData.receivedBy = metadata.receivedBy
            updateData.temperature = metadata.temperature
        }

        if (status === 'processed' && metadata?.processedBy) {
            updateData.processedAt = new Date()
            updateData.processedBy = metadata.processedBy
        }

        if (status === 'rejected') {
            updateData.rejectionReason = metadata?.rejectionReason
        }

        // Use updateMany for safety
        const result = await db.sampleTracking.updateMany({
            where: { id: sampleId, tenantId },
            data: updateData
        })

        // Return updated record check
        if (result.count === 0) throw new Error('Sample not found or access denied')

        return { id: sampleId, ...updateData }
    }

    /**
     * Get order by ID
     */
    static async getOrderById(tenantId: string, orderId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const order = await db.labOrder.findFirst({
            where: { id: orderId, tenantId },
            include: {
                items: true,
                patient: true,
                samples: true,
                results: true,
                referringProvider: true
            }
        })

        return order
    }

    /**
     * List orders for a tenant
     */
    static async listOrders(tenantId: string, filters?: {
        status?: string
        patientId?: string
        sourceType?: string
    }) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const orders = await db.labOrder.findMany({
            where: {
                tenantId,
                status: filters?.status,
                patientId: filters?.patientId,
                sourceType: filters?.sourceType
            },
            include: {
                patient: true,
                items: true
            },
            orderBy: {
                createdAt: 'desc'
            }
        })

        return orders
    }

    /**
     * Update order status
     */
    static async updateOrderStatus(
        tenantId: string,
        orderId: string,
        status: 'pending' | 'collected' | 'processing' | 'completed' | 'cancelled'
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const result = await db.labOrder.updateMany({
            where: { id: orderId, tenantId },
            data: { status }
        })

        if (result.count === 0) throw new Error('Order not found or access denied')

        return { id: orderId, status }
    }
}
