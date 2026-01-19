import { describe, it, expect, beforeEach, vi } from 'vitest'
import { PurchaseOrderService } from '../src/diagnostic/purchase-order-service'
import { getDiagnosticTenantContext } from '@healthai/database'

// Mock the database
vi.mock('@healthai/database', () => ({
    getDiagnosticTenantContext: vi.fn()
}))

describe('PurchaseOrderService', () => {
    const mockTenantId = 'test-tenant-123'
    let mockPrisma: any

    beforeEach(() => {
        mockPrisma = {
            purchaseOrder: {
                findFirst: vi.fn(),
                findMany: vi.fn(),
                findUnique: vi.fn(),
                create: vi.fn(),
                update: vi.fn()
            },
            vendor: {
                findUnique: vi.fn()
            },
            inventoryItem: {
                findMany: vi.fn(),
                update: vi.fn()
            },
            stockMovement: {
                create: vi.fn()
            },
            $transaction: vi.fn((callback) => callback(mockPrisma))
        }
        vi.mocked(getDiagnosticTenantContext).mockReturnValue(mockPrisma)
    })

    describe('generatePONumber', () => {
        it('should generate PO number with correct format', async () => {
            mockPrisma.purchaseOrder.findFirst.mockResolvedValue(null)

            const poNumber = await PurchaseOrderService.generatePONumber(mockTenantId)

            expect(poNumber).toMatch(/^PO-\d{6}-\d{4}$/)
            expect(poNumber).toContain('PO-')
        })

        it('should increment sequence number for existing POs', async () => {
            const now = new Date()
            const yearMonth = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`
            const existingPO = {
                poNumber: `PO-${yearMonth}-0005`
            }

            mockPrisma.purchaseOrder.findFirst.mockResolvedValue(existingPO)

            const poNumber = await PurchaseOrderService.generatePONumber(mockTenantId)

            expect(poNumber).toBe(`PO-${yearMonth}-0006`)
        })
    })

    describe('calculateGST', () => {
        it('should calculate CGST and SGST for same state', () => {
            const items = [
                { quantity: 10, unitPrice: 100, gstRate: 18 }
            ]

            const result = PurchaseOrderService.calculateGST(items, 'Maharashtra', 'Maharashtra')

            expect(result.subtotal).toBe(1000)
            expect(result.cgst).toBe(90) // 9% of 1000
            expect(result.sgst).toBe(90) // 9% of 1000
            expect(result.igst).toBe(0)
            expect(result.total).toBe(1180)
        })

        it('should calculate IGST for different states', () => {
            const items = [
                { quantity: 10, unitPrice: 100, gstRate: 18 }
            ]

            const result = PurchaseOrderService.calculateGST(items, 'Karnataka', 'Maharashtra')

            expect(result.subtotal).toBe(1000)
            expect(result.cgst).toBe(0)
            expect(result.sgst).toBe(0)
            expect(result.igst).toBe(180) // 18% of 1000
            expect(result.total).toBe(1180)
        })

        it('should handle multiple items with different GST rates', () => {
            const items = [
                { quantity: 10, unitPrice: 100, gstRate: 18 },
                { quantity: 5, unitPrice: 200, gstRate: 12 }
            ]

            const result = PurchaseOrderService.calculateGST(items, 'Maharashtra', 'Maharashtra')

            expect(result.subtotal).toBe(2000) // 1000 + 1000
            expect(result.cgst).toBe(120) // (180 + 120) / 2
            expect(result.sgst).toBe(120)
            expect(result.total).toBe(2240)
        })

        it('should handle null vendor state as different state', () => {
            const items = [
                { quantity: 10, unitPrice: 100, gstRate: 18 }
            ]

            const result = PurchaseOrderService.calculateGST(items, null, 'Maharashtra')

            expect(result.igst).toBe(180)
            expect(result.cgst).toBe(0)
            expect(result.sgst).toBe(0)
        })
    })

    describe('create', () => {
        it('should create purchase order with items', async () => {
            const vendor = {
                id: 'vendor-1',
                name: 'Test Vendor',
                state: 'Maharashtra'
            }

            const inventoryItems = [
                { id: 'item-1', name: 'Item 1' },
                { id: 'item-2', name: 'Item 2' }
            ]

            const createdPO = {
                id: 'po-1',
                poNumber: 'PO-202601-0001',
                vendorId: 'vendor-1',
                status: 'DRAFT',
                subtotal: 2000,
                cgst: 180,
                sgst: 180,
                igst: 0,
                total: 2360,
                items: []
            }

            mockPrisma.vendor.findUnique.mockResolvedValue(vendor)
            mockPrisma.inventoryItem.findMany.mockResolvedValue(inventoryItems)
            mockPrisma.purchaseOrder.findFirst.mockResolvedValue(null)
            mockPrisma.purchaseOrder.create.mockResolvedValue(createdPO)

            const data = {
                vendorId: 'vendor-1',
                items: [
                    { inventoryItemId: 'item-1', quantity: 10, unitPrice: 100, gstRate: 18 },
                    { inventoryItemId: 'item-2', quantity: 10, unitPrice: 100, gstRate: 18 }
                ]
            }

            const result = await PurchaseOrderService.create(mockTenantId, data)

            expect(result).toBeDefined()
            expect(result.status).toBe('DRAFT')
            expect(mockPrisma.purchaseOrder.create).toHaveBeenCalled()
        })

        it('should throw error if vendor not found', async () => {
            mockPrisma.vendor.findUnique.mockResolvedValue(null)

            const data = {
                vendorId: 'invalid-vendor',
                items: [
                    { inventoryItemId: 'item-1', quantity: 10, unitPrice: 100, gstRate: 18 }
                ]
            }

            await expect(PurchaseOrderService.create(mockTenantId, data)).rejects.toThrow('Vendor not found')
        })

        it('should throw error if inventory items not found', async () => {
            const vendor = { id: 'vendor-1', state: 'Maharashtra' }
            mockPrisma.vendor.findUnique.mockResolvedValue(vendor)
            mockPrisma.inventoryItem.findMany.mockResolvedValue([]) // No items found

            const data = {
                vendorId: 'vendor-1',
                items: [
                    { inventoryItemId: 'item-1', quantity: 10, unitPrice: 100, gstRate: 18 }
                ]
            }

            await expect(PurchaseOrderService.create(mockTenantId, data)).rejects.toThrow('One or more inventory items not found')
        })
    })

    describe('findMany', () => {
        it('should find purchase orders with filters', async () => {
            const mockPOs = [
                {
                    id: 'po-1',
                    poNumber: 'PO-202601-0001',
                    status: 'DRAFT',
                    vendor: { name: 'Vendor 1' },
                    _count: { items: 3 }
                }
            ]

            mockPrisma.purchaseOrder.findMany.mockResolvedValue(mockPOs)

            const result = await PurchaseOrderService.findMany(mockTenantId, { status: 'DRAFT' })

            expect(result).toHaveLength(1)
            expect(result[0].status).toBe('DRAFT')
            expect(mockPrisma.purchaseOrder.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({
                        tenantId: mockTenantId,
                        status: 'DRAFT'
                    })
                })
            )
        })

        it('should filter by date range', async () => {
            mockPrisma.purchaseOrder.findMany.mockResolvedValue([])

            const fromDate = new Date('2024-01-01')
            const toDate = new Date('2024-12-31')

            await PurchaseOrderService.findMany(mockTenantId, { fromDate, toDate })

            expect(mockPrisma.purchaseOrder.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({
                        createdAt: {
                            gte: fromDate,
                            lte: toDate
                        }
                    })
                })
            )
        })
    })

    describe('approve', () => {
        it('should approve purchase order', async () => {
            const mockPO = {
                id: 'po-1',
                status: 'DRAFT',
                tenantId: mockTenantId
            }

            const approvedPO = {
                ...mockPO,
                status: 'APPROVED',
                approvedBy: 'user-1',
                approvedAt: new Date()
            }

            mockPrisma.purchaseOrder.findUnique.mockResolvedValue(mockPO)
            mockPrisma.purchaseOrder.update.mockResolvedValue(approvedPO)

            const result = await PurchaseOrderService.approve(mockTenantId, 'po-1', 'user-1')

            expect(result.status).toBe('APPROVED')
            expect(mockPrisma.purchaseOrder.update).toHaveBeenCalledWith(
                expect.objectContaining({
                    data: expect.objectContaining({
                        status: 'APPROVED',
                        approvedBy: 'user-1'
                    })
                })
            )
        })

        it('should throw error if PO not found', async () => {
            mockPrisma.purchaseOrder.findUnique.mockResolvedValue(null)

            await expect(PurchaseOrderService.approve(mockTenantId, 'invalid-po', 'user-1'))
                .rejects.toThrow('Purchase order not found')
        })

        it('should throw error if PO already received', async () => {
            const mockPO = {
                id: 'po-1',
                status: 'RECEIVED',
                tenantId: mockTenantId
            }

            mockPrisma.purchaseOrder.findUnique.mockResolvedValue(mockPO)

            await expect(PurchaseOrderService.approve(mockTenantId, 'po-1', 'user-1'))
                .rejects.toThrow('Cannot approve purchase order with status: RECEIVED')
        })
    })

    describe('receive', () => {
        it('should process GRN and update stock', async () => {
            const mockPO = {
                id: 'po-1',
                status: 'APPROVED',
                tenantId: mockTenantId,
                items: [
                    { id: 'poi-1', inventoryItemId: 'item-1', quantity: 10 },
                    { id: 'poi-2', inventoryItemId: 'item-2', quantity: 5 }
                ]
            }

            const receivedPO = {
                ...mockPO,
                status: 'RECEIVED',
                grnNumber: 'GRN-001',
                receivedDate: new Date()
            }

            mockPrisma.purchaseOrder.findUnique.mockResolvedValue(mockPO)
            mockPrisma.purchaseOrder.update.mockResolvedValue(receivedPO)

            const grnData = {
                grnNumber: 'GRN-001',
                receivedDate: new Date(),
                items: [
                    { purchaseOrderItemId: 'poi-1', receivedQuantity: 10 },
                    { purchaseOrderItemId: 'poi-2', receivedQuantity: 5 }
                ]
            }

            const result = await PurchaseOrderService.receive(mockTenantId, 'po-1', grnData, 'user-1')

            expect(result.status).toBe('RECEIVED')
            expect(mockPrisma.inventoryItem.update).toHaveBeenCalledTimes(2)
            expect(mockPrisma.stockMovement.create).toHaveBeenCalledTimes(2)
        })

        it('should throw error if received quantity exceeds ordered', async () => {
            const mockPO = {
                id: 'po-1',
                status: 'APPROVED',
                items: [
                    { id: 'poi-1', inventoryItemId: 'item-1', quantity: 10 }
                ]
            }

            mockPrisma.purchaseOrder.findUnique.mockResolvedValue(mockPO)

            const grnData = {
                grnNumber: 'GRN-001',
                receivedDate: new Date(),
                items: [
                    { purchaseOrderItemId: 'poi-1', receivedQuantity: 15 } // More than ordered
                ]
            }

            await expect(PurchaseOrderService.receive(mockTenantId, 'po-1', grnData, 'user-1'))
                .rejects.toThrow('Received quantity cannot exceed ordered quantity')
        })

        it('should throw error if PO not approved', async () => {
            const mockPO = {
                id: 'po-1',
                status: 'DRAFT',
                items: []
            }

            mockPrisma.purchaseOrder.findUnique.mockResolvedValue(mockPO)

            const grnData = {
                grnNumber: 'GRN-001',
                receivedDate: new Date(),
                items: []
            }

            await expect(PurchaseOrderService.receive(mockTenantId, 'po-1', grnData, 'user-1'))
                .rejects.toThrow('Cannot receive purchase order with status: DRAFT')
        })
    })
})
