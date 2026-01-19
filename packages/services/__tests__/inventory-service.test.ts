import { describe, it, expect, beforeEach, vi } from 'vitest'
import { InventoryService } from '../diagnostic/inventory-service'

// Mock the database context
vi.mock('@healthai/database', () => ({
    getDiagnosticTenantContext: vi.fn()
}))

import { getDiagnosticTenantContext } from '@healthai/database'

describe('InventoryService', () => {
    const mockTenantId = 'test-tenant-123'
    const mockDb = {
        inventoryItem: {
            findMany: vi.fn(),
            findFirst: vi.fn(),
            create: vi.fn(),
            update: vi.fn(),
            fields: {
                minStock: 'minStock'
            }
        },
        stockMovement: {
            create: vi.fn()
        },
        inventoryBatch: {
            create: vi.fn(),
            update: vi.fn()
        },
        $transaction: vi.fn()
    }

    beforeEach(() => {
        vi.clearAllMocks()
            ; (getDiagnosticTenantContext as any).mockResolvedValue({ db: mockDb })
    })

    describe('create', () => {
        it('should create inventory item with valid data', async () => {
            const createData = {
                name: 'Glucose Reagent',
                sku: 'REG-001',
                category: 'reagent',
                unit: 'ml',
                minStock: 100,
                unitPrice: 250,
                gstRate: 18,
                hsnCode: '38220000'
            }

            const mockCreated = {
                id: 'inv-1',
                tenantId: mockTenantId,
                ...createData,
                currentStock: 0,
                batchTracking: false,
                expiryTracking: false,
                isActive: true
            }

            mockDb.inventoryItem.findFirst.mockResolvedValue(null) // SKU doesn't exist
            mockDb.inventoryItem.create.mockResolvedValue(mockCreated)

            const result = await InventoryService.create(mockTenantId, createData)

            expect(result).toEqual(mockCreated)
            expect(mockDb.inventoryItem.create).toHaveBeenCalled()
        })

        it('should throw error for invalid GST rate', async () => {
            const createData = {
                name: 'Test Item',
                sku: 'TEST-001',
                category: 'reagent',
                unit: 'ml',
                minStock: 10,
                unitPrice: 100,
                gstRate: 15 // Invalid GST rate
            }

            await expect(
                InventoryService.create(mockTenantId, createData)
            ).rejects.toThrow('Invalid GST rate')
        })

        it('should throw error for negative min stock', async () => {
            const createData = {
                name: 'Test Item',
                sku: 'TEST-001',
                category: 'reagent',
                unit: 'ml',
                minStock: -10, // Negative
                unitPrice: 100,
                gstRate: 18
            }

            await expect(
                InventoryService.create(mockTenantId, createData)
            ).rejects.toThrow('Minimum stock cannot be negative')
        })

        it('should throw error for duplicate SKU', async () => {
            const createData = {
                name: 'Test Item',
                sku: 'EXISTING-SKU',
                category: 'reagent',
                unit: 'ml',
                minStock: 10,
                unitPrice: 100,
                gstRate: 18
            }

            mockDb.inventoryItem.findFirst.mockResolvedValue({ id: 'existing', sku: 'EXISTING-SKU' })

            await expect(
                InventoryService.create(mockTenantId, createData)
            ).rejects.toThrow("SKU 'EXISTING-SKU' already exists")
        })

        it('should throw error if max stock < min stock', async () => {
            const createData = {
                name: 'Test Item',
                sku: 'TEST-001',
                category: 'reagent',
                unit: 'ml',
                minStock: 100,
                maxStock: 50, // Less than min
                unitPrice: 100,
                gstRate: 18
            }

            await expect(
                InventoryService.create(mockTenantId, createData)
            ).rejects.toThrow('Maximum stock cannot be less than minimum stock')
        })
    })

    describe('recordStockMovement', () => {
        it('should record stock IN movement', async () => {
            const mockItem = {
                id: 'inv-1',
                tenantId: mockTenantId,
                currentStock: 100,
                batchTracking: false
            }

            const movementData = {
                inventoryItemId: 'inv-1',
                type: 'IN' as const,
                quantity: 50,
                performedBy: 'user-1'
            }

            mockDb.inventoryItem.findFirst.mockResolvedValue(mockItem)
            mockDb.$transaction.mockImplementation(async (operations: any[]) => {
                return [
                    { id: 'movement-1', ...movementData },
                    { ...mockItem, currentStock: 150 }
                ]
            })

            const result = await InventoryService.recordStockMovement(mockTenantId, movementData)

            expect(result).toBeDefined()
            expect(mockDb.$transaction).toHaveBeenCalled()
        })

        it('should throw error for insufficient stock on OUT movement', async () => {
            const mockItem = {
                id: 'inv-1',
                tenantId: mockTenantId,
                currentStock: 10,
                batchTracking: false
            }

            const movementData = {
                inventoryItemId: 'inv-1',
                type: 'OUT' as const,
                quantity: 50, // More than available
                performedBy: 'user-1'
            }

            mockDb.inventoryItem.findFirst.mockResolvedValue(mockItem)

            await expect(
                InventoryService.recordStockMovement(mockTenantId, movementData)
            ).rejects.toThrow('Insufficient stock')
        })

        it('should require batch ID for batch-tracked items on OUT', async () => {
            const mockItem = {
                id: 'inv-1',
                tenantId: mockTenantId,
                currentStock: 100,
                batchTracking: true // Batch tracking enabled
            }

            const movementData = {
                inventoryItemId: 'inv-1',
                type: 'OUT' as const,
                quantity: 10,
                performedBy: 'user-1'
                // Missing batchId
            }

            mockDb.inventoryItem.findFirst.mockResolvedValue(mockItem)

            await expect(
                InventoryService.recordStockMovement(mockTenantId, movementData)
            ).rejects.toThrow('Batch ID is required')
        })

        it('should handle ADJUSTMENT movement', async () => {
            const mockItem = {
                id: 'inv-1',
                tenantId: mockTenantId,
                currentStock: 100,
                batchTracking: false
            }

            const movementData = {
                inventoryItemId: 'inv-1',
                type: 'ADJUSTMENT' as const,
                quantity: 75, // Set to 75
                performedBy: 'user-1',
                reason: 'Physical count adjustment'
            }

            mockDb.inventoryItem.findFirst.mockResolvedValue(mockItem)
            mockDb.$transaction.mockImplementation(async (operations: any[]) => {
                return [
                    { id: 'movement-1', ...movementData },
                    { ...mockItem, currentStock: 75 }
                ]
            })

            await InventoryService.recordStockMovement(mockTenantId, movementData)

            expect(mockDb.$transaction).toHaveBeenCalled()
        })
    })

    describe('getLowStockItems', () => {
        it('should return items with currentStock <= minStock', async () => {
            const mockItems = [
                {
                    id: 'inv-1',
                    name: 'Low Stock Item',
                    currentStock: 5,
                    minStock: 10
                }
            ]

            mockDb.inventoryItem.findMany.mockResolvedValue(mockItems)

            const result = await InventoryService.getLowStockItems(mockTenantId)

            expect(result).toEqual(mockItems)
        })
    })

    describe('getExpiringItems', () => {
        it('should return items with batches expiring in X days', async () => {
            const mockItems = [
                {
                    id: 'inv-1',
                    name: 'Expiring Item',
                    batches: [
                        {
                            id: 'batch-1',
                            batchNumber: 'B001',
                            expiryDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000) // 20 days
                        }
                    ]
                }
            ]

            mockDb.inventoryItem.findMany.mockResolvedValue(mockItems)

            const result = await InventoryService.getExpiringItems(mockTenantId, 30)

            expect(result).toEqual(mockItems)
        })
    })

    describe('createBatch', () => {
        it('should create batch for batch-tracked item', async () => {
            const mockItem = {
                id: 'inv-1',
                tenantId: mockTenantId,
                batchTracking: true,
                expiryTracking: true
            }

            const batchData = {
                inventoryItemId: 'inv-1',
                batchNumber: 'B001',
                quantity: 100,
                expiryDate: new Date('2025-12-31'),
                unitCost: 200
            }

            mockDb.inventoryItem.findFirst.mockResolvedValue(mockItem)
            mockDb.inventoryBatch.create.mockResolvedValue({
                id: 'batch-1',
                tenantId: mockTenantId,
                ...batchData,
                remainingQuantity: 100
            })

            const result = await InventoryService.createBatch(mockTenantId, batchData)

            expect(result).toBeDefined()
            expect(mockDb.inventoryBatch.create).toHaveBeenCalled()
        })

        it('should throw error if batch tracking not enabled', async () => {
            const mockItem = {
                id: 'inv-1',
                tenantId: mockTenantId,
                batchTracking: false // Not enabled
            }

            const batchData = {
                inventoryItemId: 'inv-1',
                batchNumber: 'B001',
                quantity: 100,
                unitCost: 200
            }

            mockDb.inventoryItem.findFirst.mockResolvedValue(mockItem)

            await expect(
                InventoryService.createBatch(mockTenantId, batchData)
            ).rejects.toThrow('Batch tracking is not enabled')
        })

        it('should require expiry date if expiry tracking enabled', async () => {
            const mockItem = {
                id: 'inv-1',
                tenantId: mockTenantId,
                batchTracking: true,
                expiryTracking: true
            }

            const batchData = {
                inventoryItemId: 'inv-1',
                batchNumber: 'B001',
                quantity: 100,
                unitCost: 200
                // Missing expiryDate
            }

            mockDb.inventoryItem.findFirst.mockResolvedValue(mockItem)

            await expect(
                InventoryService.createBatch(mockTenantId, batchData)
            ).rejects.toThrow('Expiry date is required')
        })
    })

    describe('tenant isolation', () => {
        it('should only access items for specified tenant', async () => {
            mockDb.inventoryItem.findMany.mockResolvedValue([])

            await InventoryService.findMany(mockTenantId)

            expect(mockDb.inventoryItem.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({
                        tenantId: mockTenantId
                    })
                })
            )
        })
    })
})
