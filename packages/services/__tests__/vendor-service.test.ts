import { describe, it, expect, beforeEach, vi } from 'vitest'
import { VendorService } from '../diagnostic/vendor-service'

// Mock the database context
vi.mock('@healthai/database', () => ({
    getDiagnosticTenantContext: vi.fn()
}))

import { getDiagnosticTenantContext } from '@healthai/database'

describe('VendorService', () => {
    const mockTenantId = 'test-tenant-123'
    const mockDb = {
        vendor: {
            findMany: vi.fn(),
            findFirst: vi.fn(),
            create: vi.fn(),
            update: vi.fn()
        },
        purchaseOrder: {
            findMany: vi.fn()
        }
    }

    beforeEach(() => {
        vi.clearAllMocks()
            ; (getDiagnosticTenantContext as any).mockResolvedValue({ db: mockDb })
    })

    describe('create', () => {
        it('should create vendor with valid data', async () => {
            const createData = {
                name: 'ABC Suppliers',
                code: 'VEN-001',
                phone: '9876543210',
                gstNumber: '22AAAAA0000A1Z5',
                panNumber: 'AAAAA0000A',
                pincode: '560001',
                state: 'Karnataka'
            }

            const mockCreated = {
                id: 'vendor-1',
                tenantId: mockTenantId,
                ...createData,
                isActive: true
            }

            mockDb.vendor.findFirst.mockResolvedValue(null) // Code doesn't exist
            mockDb.vendor.create.mockResolvedValue(mockCreated)

            const result = await VendorService.create(mockTenantId, createData)

            expect(result).toEqual(mockCreated)
            expect(mockDb.vendor.create).toHaveBeenCalled()
        })

        it('should throw error for duplicate vendor code', async () => {
            const createData = {
                name: 'Test Vendor',
                code: 'EXISTING-CODE'
            }

            mockDb.vendor.findFirst.mockResolvedValue({ id: 'existing', code: 'EXISTING-CODE' })

            await expect(
                VendorService.create(mockTenantId, createData)
            ).rejects.toThrow("Vendor code 'EXISTING-CODE' already exists")
        })

        it('should validate GST number format', async () => {
            const createData = {
                name: 'Test Vendor',
                code: 'VEN-001',
                gstNumber: 'INVALID-GST' // Invalid format
            }

            mockDb.vendor.findFirst.mockResolvedValue(null)

            await expect(
                VendorService.create(mockTenantId, createData)
            ).rejects.toThrow('Invalid GST number format')
        })

        it('should accept valid GST number', async () => {
            const createData = {
                name: 'Test Vendor',
                code: 'VEN-001',
                gstNumber: '22AAAAA0000A1Z5' // Valid format
            }

            mockDb.vendor.findFirst.mockResolvedValue(null)
            mockDb.vendor.create.mockResolvedValue({ id: 'vendor-1', ...createData })

            await VendorService.create(mockTenantId, createData)

            expect(mockDb.vendor.create).toHaveBeenCalled()
        })

        it('should validate PAN number format', async () => {
            const createData = {
                name: 'Test Vendor',
                code: 'VEN-001',
                panNumber: 'INVALID' // Invalid format
            }

            mockDb.vendor.findFirst.mockResolvedValue(null)

            await expect(
                VendorService.create(mockTenantId, createData)
            ).rejects.toThrow('Invalid PAN number format')
        })

        it('should accept valid PAN number', async () => {
            const createData = {
                name: 'Test Vendor',
                code: 'VEN-001',
                panNumber: 'ABCDE1234F' // Valid format
            }

            mockDb.vendor.findFirst.mockResolvedValue(null)
            mockDb.vendor.create.mockResolvedValue({ id: 'vendor-1', ...createData })

            await VendorService.create(mockTenantId, createData)

            expect(mockDb.vendor.create).toHaveBeenCalled()
        })

        it('should validate phone number (10 digits)', async () => {
            const createData = {
                name: 'Test Vendor',
                code: 'VEN-001',
                phone: '123' // Invalid - not 10 digits
            }

            mockDb.vendor.findFirst.mockResolvedValue(null)

            await expect(
                VendorService.create(mockTenantId, createData)
            ).rejects.toThrow('Invalid phone number')
        })

        it('should accept valid phone number', async () => {
            const createData = {
                name: 'Test Vendor',
                code: 'VEN-001',
                phone: '9876543210' // Valid - 10 digits
            }

            mockDb.vendor.findFirst.mockResolvedValue(null)
            mockDb.vendor.create.mockResolvedValue({ id: 'vendor-1', ...createData })

            await VendorService.create(mockTenantId, createData)

            expect(mockDb.vendor.create).toHaveBeenCalled()
        })

        it('should validate pincode (6 digits)', async () => {
            const createData = {
                name: 'Test Vendor',
                code: 'VEN-001',
                pincode: '123' // Invalid - not 6 digits
            }

            mockDb.vendor.findFirst.mockResolvedValue(null)

            await expect(
                VendorService.create(mockTenantId, createData)
            ).rejects.toThrow('Invalid pincode')
        })

        it('should accept valid pincode', async () => {
            const createData = {
                name: 'Test Vendor',
                code: 'VEN-001',
                pincode: '560001' // Valid - 6 digits
            }

            mockDb.vendor.findFirst.mockResolvedValue(null)
            mockDb.vendor.create.mockResolvedValue({ id: 'vendor-1', ...createData })

            await VendorService.create(mockTenantId, createData)

            expect(mockDb.vendor.create).toHaveBeenCalled()
        })
    })

    describe('getStatistics', () => {
        it('should calculate vendor statistics correctly', async () => {
            const mockPurchaseOrders = [
                {
                    id: 'po-1',
                    tenantId: mockTenantId,
                    vendorId: 'vendor-1',
                    status: 'RECEIVED',
                    total: 10000,
                    orderDate: new Date('2024-01-15')
                },
                {
                    id: 'po-2',
                    tenantId: mockTenantId,
                    vendorId: 'vendor-1',
                    status: 'PENDING_APPROVAL',
                    total: 5000,
                    orderDate: new Date('2024-01-20')
                },
                {
                    id: 'po-3',
                    tenantId: mockTenantId,
                    vendorId: 'vendor-1',
                    status: 'APPROVED',
                    total: 7500,
                    orderDate: new Date('2024-01-25')
                }
            ]

            mockDb.purchaseOrder.findMany.mockResolvedValue(mockPurchaseOrders)

            const stats = await VendorService.getStatistics(mockTenantId, 'vendor-1')

            expect(stats.totalPurchaseOrders).toBe(3)
            expect(stats.totalPurchaseValue).toBe(22500)
            expect(stats.pendingOrders).toBe(2) // PENDING_APPROVAL + APPROVED
            expect(stats.lastOrderDate).toEqual(new Date('2024-01-25'))
        })

        it('should handle vendor with no purchase orders', async () => {
            mockDb.purchaseOrder.findMany.mockResolvedValue([])

            const stats = await VendorService.getStatistics(mockTenantId, 'vendor-1')

            expect(stats.totalPurchaseOrders).toBe(0)
            expect(stats.totalPurchaseValue).toBe(0)
            expect(stats.pendingOrders).toBe(0)
            expect(stats.lastOrderDate).toBeNull()
        })
    })

    describe('delete', () => {
        it('should soft delete vendor', async () => {
            const mockVendor = {
                id: 'vendor-1',
                tenantId: mockTenantId,
                name: 'Test Vendor',
                isActive: true
            }

            mockDb.vendor.findFirst.mockResolvedValue(mockVendor)
            mockDb.vendor.update.mockResolvedValue({ ...mockVendor, isActive: false })

            await VendorService.delete(mockTenantId, 'vendor-1')

            expect(mockDb.vendor.update).toHaveBeenCalledWith({
                where: { id: 'vendor-1' },
                data: { isActive: false }
            })
        })

        it('should throw error if vendor not found', async () => {
            mockDb.vendor.findFirst.mockResolvedValue(null)

            await expect(
                VendorService.delete(mockTenantId, 'non-existent')
            ).rejects.toThrow('Vendor not found')
        })
    })

    describe('tenant isolation', () => {
        it('should only access vendors for specified tenant', async () => {
            mockDb.vendor.findMany.mockResolvedValue([])

            await VendorService.findMany(mockTenantId)

            expect(mockDb.vendor.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({
                        tenantId: mockTenantId
                    })
                })
            )
        })
    })
})
