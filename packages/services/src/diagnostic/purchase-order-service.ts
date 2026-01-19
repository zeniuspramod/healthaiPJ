import { getDiagnosticTenantContext } from '@healthai/database'
import type { PurchaseOrder, PurchaseOrderItem, Prisma } from '@healthai/database/diagnostic-client'

/**
 * PurchaseOrderService
 * 
 * Handles all purchase order operations including creation, approval, and GRN processing.
 * Implements Indian GST calculation (CGST/SGST for same state, IGST for different state).
 * 
 * @see ADR-001 Service Layer Pattern
 */
export class PurchaseOrderService {
    /**
     * Generate unique PO number
     * Format: PO-YYYYMM-XXXX
     * 
     * @param tenantId - Tenant identifier
     * @returns Generated PO number
     */
    static async generatePONumber(tenantId: string): Promise<string> {
        const { db: prisma } = await getDiagnosticTenantContext(tenantId)

        const now = new Date()
        const yearMonth = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`
        const prefix = `PO-${yearMonth}-`

        // Get last PO number for this month
        const lastPO = await prisma.purchaseOrder.findFirst({
            where: {
                tenantId,
                poNumber: {
                    startsWith: prefix
                }
            },
            orderBy: {
                poNumber: 'desc'
            }
        })

        let sequence = 1
        if (lastPO) {
            const lastSequence = parseInt(lastPO.poNumber.split('-')[2])
            sequence = lastSequence + 1
        }

        return `${prefix}${String(sequence).padStart(4, '0')}`
    }

    /**
     * Calculate GST amounts based on vendor and tenant states
     * 
     * @param items - Purchase order items
     * @param vendorState - Vendor's state
     * @param tenantState - Tenant's state
     * @returns GST breakdown (CGST, SGST, IGST)
     */
    static calculateGST(
        items: Array<{ quantity: number; unitPrice: number; gstRate: number }>,
        vendorState: string | null,
        tenantState: string
    ): { subtotal: number; cgst: number; sgst: number; igst: number; total: number } {
        const subtotal = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0)

        const isSameState = vendorState?.toLowerCase() === tenantState.toLowerCase()

        let cgst = 0
        let sgst = 0
        let igst = 0

        items.forEach(item => {
            const itemTotal = item.quantity * item.unitPrice
            const gstAmount = (itemTotal * item.gstRate) / 100

            if (isSameState) {
                // Same state: Split GST into CGST and SGST
                cgst += gstAmount / 2
                sgst += gstAmount / 2
            } else {
                // Different state: Use IGST
                igst += gstAmount
            }
        })

        const total = subtotal + cgst + sgst + igst

        return {
            subtotal: Math.round(subtotal * 100) / 100,
            cgst: Math.round(cgst * 100) / 100,
            sgst: Math.round(sgst * 100) / 100,
            igst: Math.round(igst * 100) / 100,
            total: Math.round(total * 100) / 100
        }
    }

    /**
     * Create new purchase order
     * 
     * @param tenantId - Tenant identifier
     * @param data - Purchase order data with items
     * @returns Created purchase order with items
     */
    static async create(
        tenantId: string,
        data: {
            vendorId: string
            expectedDeliveryDate?: Date
            notes?: string
            items: Array<{
                inventoryItemId: string
                quantity: number
                unitPrice: number
                gstRate: number
            }>
        },
        createdBy: string
    ): Promise<PurchaseOrder & { items: PurchaseOrderItem[] }> {
        const { db: prisma } = await getDiagnosticTenantContext(tenantId)

        // Validate vendor exists
        const vendor = await prisma.vendor.findUnique({
            where: { id: data.vendorId, tenantId }
        })

        if (!vendor) {
            throw new Error('Vendor not found')
        }

        // Validate all inventory items exist
        const itemIds = data.items.map(item => item.inventoryItemId)
        const inventoryItems = await prisma.inventoryItem.findMany({
            where: {
                id: { in: itemIds },
                tenantId
            }
        })

        if (inventoryItems.length !== itemIds.length) {
            throw new Error('One or more inventory items not found')
        }

        // Get tenant state (assuming stored in tenant settings or default)
        const tenantState = 'Maharashtra' // TODO: Get from tenant settings

        // Calculate GST
        const gstCalc = this.calculateGST(data.items, vendor.state, tenantState)

        // Generate PO number
        const poNumber = await this.generatePONumber(tenantId)

        // Create PO with items in transaction
        const purchaseOrder = await prisma.purchaseOrder.create({
            data: {
                tenantId,
                poNumber,
                vendorId: data.vendorId,
                status: 'DRAFT',
                expectedDeliveryDate: data.expectedDeliveryDate,
                subtotal: gstCalc.subtotal,
                cgst: gstCalc.cgst,
                sgst: gstCalc.sgst,
                igst: gstCalc.igst,
                total: gstCalc.total,
                notes: data.notes,
                createdBy,
                items: {
                    create: data.items.map(item => ({
                        inventoryItemId: item.inventoryItemId,
                        quantity: item.quantity,
                        unitPrice: item.unitPrice,
                        gstRate: item.gstRate,
                        amount: item.quantity * item.unitPrice,
                        gstAmount: (item.quantity * item.unitPrice * item.gstRate) / 100,
                        totalAmount: item.quantity * item.unitPrice + ((item.quantity * item.unitPrice * item.gstRate) / 100)
                    }))
                }
            },
            include: {
                items: true
            }
        })

        return purchaseOrder
    }

    /**
     * Find many purchase orders with filters
     * 
     * @param tenantId - Tenant identifier
     * @param filters - Optional filters
     * @returns List of purchase orders
     */
    static async findMany(
        tenantId: string,
        filters?: {
            status?: string
            vendorId?: string
            fromDate?: Date
            toDate?: Date
        }
    ): Promise<Array<PurchaseOrder & { vendor: { name: string }; _count: { items: number } }>> {
        const { db: prisma } = await getDiagnosticTenantContext(tenantId)

        const where: Prisma.PurchaseOrderWhereInput = {
            tenantId
        }

        if (filters?.status) {
            where.status = filters.status as any
        }

        if (filters?.vendorId) {
            where.vendorId = filters.vendorId
        }

        if (filters?.fromDate || filters?.toDate) {
            where.createdAt = {}
            if (filters.fromDate) {
                where.createdAt.gte = filters.fromDate
            }
            if (filters.toDate) {
                where.createdAt.lte = filters.toDate
            }
        }

        return prisma.purchaseOrder.findMany({
            where,
            include: {
                vendor: {
                    select: {
                        name: true
                    }
                },
                _count: {
                    select: {
                        items: true
                    }
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        })
    }

    /**
     * Find purchase order by ID
     * 
     * @param tenantId - Tenant identifier
     * @param id - Purchase order ID
     * @returns Purchase order with items and vendor
     */
    static async findById(
        tenantId: string,
        id: string
    ): Promise<(PurchaseOrder & { items: Array<PurchaseOrderItem & { inventoryItem: { name: string; unit: string } }>; vendor: any }) | null> {
        const { db: prisma } = await getDiagnosticTenantContext(tenantId)

        return prisma.purchaseOrder.findUnique({
            where: {
                id,
                tenantId
            },
            include: {
                items: {
                    include: {
                        inventoryItem: {
                            select: {
                                name: true,
                                unit: true
                            }
                        }
                    }
                },
                vendor: true
            }
        })
    }

    /**
     * Approve purchase order
     * 
     * @param tenantId - Tenant identifier
     * @param id - Purchase order ID
     * @param approvedBy - User ID who approved
     * @returns Updated purchase order
     */
    static async approve(
        tenantId: string,
        id: string,
        approvedBy: string
    ): Promise<PurchaseOrder> {
        const { db: prisma } = await getDiagnosticTenantContext(tenantId)

        const po = await prisma.purchaseOrder.findUnique({
            where: { id, tenantId }
        })

        if (!po) {
            throw new Error('Purchase order not found')
        }

        if (po.status !== 'DRAFT' && po.status !== 'PENDING') {
            throw new Error(`Cannot approve purchase order with status: ${po.status}`)
        }

        return prisma.purchaseOrder.update({
            where: { id, tenantId },
            data: {
                status: 'APPROVED',
                approvedBy,
                approvedAt: new Date()
            }
        })
    }

    /**
     * Receive purchase order (GRN processing)
     * 
     * @param tenantId - Tenant identifier
     * @param id - Purchase order ID
     * @param grnData - GRN data with received quantities
     * @param receivedBy - User ID who received
     * @returns Updated purchase order
     */
    static async receive(
        tenantId: string,
        id: string,
        grnData: {
            grnNumber: string
            receivedAt: Date
            items: Array<{
                purchaseOrderItemId: string
                receivedQuantity: number
            }>
            notes?: string
        },
        receivedBy: string
    ): Promise<PurchaseOrder> {
        const { db: prisma } = await getDiagnosticTenantContext(tenantId)

        // Get PO with items
        const po = await prisma.purchaseOrder.findUnique({
            where: { id, tenantId },
            include: { items: true }
        })

        if (!po) {
            throw new Error('Purchase order not found')
        }

        if (po.status !== 'APPROVED') {
            throw new Error(`Cannot receive purchase order with status: ${po.status}`)
        }

        // Validate received quantities
        for (const receivedItem of grnData.items) {
            const poItem = po.items.find(i => i.id === receivedItem.purchaseOrderItemId)
            if (!poItem) {
                throw new Error(`Purchase order item ${receivedItem.purchaseOrderItemId} not found`)
            }
            if (receivedItem.receivedQuantity > poItem.quantity) {
                throw new Error(`Received quantity cannot exceed ordered quantity for item ${poItem.inventoryItemId}`)
            }
        }

        // Update PO and create stock movements in transaction
        return prisma.$transaction(async (tx) => {
            // Update PO status
            const updatedPO = await tx.purchaseOrder.update({
                where: { id, tenantId },
                data: {
                    status: 'RECEIVED',
                    grnNumber: grnData.grnNumber,
                    receivedAt: grnData.receivedAt,
                    receivedBy,
                    notes: grnData.notes
                }
            })

            // Update inventory stock and create stock movements
            for (const receivedItem of grnData.items) {
                const poItem = po.items.find(i => i.id === receivedItem.purchaseOrderItemId)!

                // Update inventory stock
                await tx.inventoryItem.update({
                    where: {
                        id: poItem.inventoryItemId,
                        tenantId
                    },
                    data: {
                        currentStock: {
                            increment: receivedItem.receivedQuantity
                        }
                    }
                })

                // Create stock movement
                await tx.stockMovement.create({
                    data: {
                        tenantId,
                        inventoryItemId: poItem.inventoryItemId,
                        type: 'IN',
                        quantity: receivedItem.receivedQuantity,
                        referenceType: 'PURCHASE_ORDER',
                        referenceId: id,
                        reason: `GRN: ${grnData.grnNumber}`,
                        notes: grnData.notes,
                        performedBy: receivedBy
                    }
                })
            }

            return updatedPO
        })
    }

    /**
     * Submit purchase order for approval
     * Transitions: DRAFT → PENDING
     * 
     * @param tenantId - Tenant identifier
     * @param id - Purchase order ID
     * @returns Updated purchase order
     */
    static async submitForApproval(
        tenantId: string,
        id: string
    ): Promise<PurchaseOrder> {
        const { db: prisma } = await getDiagnosticTenantContext(tenantId)

        const po = await prisma.purchaseOrder.findUnique({
            where: { id, tenantId }
        })

        if (!po) {
            throw new Error('Purchase order not found')
        }

        if (po.status !== 'DRAFT') {
            throw new Error(`Cannot submit purchase order with status: ${po.status}`)
        }

        return prisma.purchaseOrder.update({
            where: { id, tenantId },
            data: {
                status: 'PENDING'
            }
        })
    }

    /**
     * Cancel purchase order
     * Allowed from: DRAFT, PENDING, APPROVED
     * 
     * @param tenantId - Tenant identifier
     * @param id - Purchase order ID
     * @param reason - Cancellation reason
     * @returns Updated purchase order
     */
    static async cancel(
        tenantId: string,
        id: string,
        reason: string
    ): Promise<PurchaseOrder> {
        const { db: prisma } = await getDiagnosticTenantContext(tenantId)

        const po = await prisma.purchaseOrder.findUnique({
            where: { id, tenantId }
        })

        if (!po) {
            throw new Error('Purchase order not found')
        }

        if (po.status === 'RECEIVED' || po.status === 'CANCELLED') {
            throw new Error(`Cannot cancel purchase order with status: ${po.status}`)
        }

        return prisma.purchaseOrder.update({
            where: { id, tenantId },
            data: {
                status: 'CANCELLED',
                notes: po.notes ? `${po.notes}\n\nCancellation Reason: ${reason}` : `Cancellation Reason: ${reason}`
            }
        })
    }

    /**
     * Update purchase order (DRAFT only)
     * 
     * @param tenantId - Tenant identifier
     * @param id - Purchase order ID
     * @param data - Update data
     * @returns Updated purchase order
     */
    static async update(
        tenantId: string,
        id: string,
        data: {
            vendorId?: string
            expectedDeliveryDate?: Date
            notes?: string
        }
    ): Promise<PurchaseOrder> {
        const { db: prisma } = await getDiagnosticTenantContext(tenantId)

        const po = await prisma.purchaseOrder.findUnique({
            where: { id, tenantId }
        })

        if (!po) {
            throw new Error('Purchase order not found')
        }

        if (po.status !== 'DRAFT') {
            throw new Error('Only DRAFT purchase orders can be edited')
        }

        return prisma.purchaseOrder.update({
            where: { id, tenantId },
            data: {
                ...(data.vendorId && { vendorId: data.vendorId }),
                ...(data.expectedDeliveryDate && { expectedDeliveryDate: data.expectedDeliveryDate }),
                ...(data.notes !== undefined && { notes: data.notes })
            }
        })
    }
}
