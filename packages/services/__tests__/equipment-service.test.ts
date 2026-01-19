import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { EquipmentService } from '../diagnostic/equipment-service'
import type { Equipment } from '@prisma/client'

// Mock the database context
vi.mock('@healthai/database', () => ({
    getDiagnosticTenantContext: vi.fn()
}))

import { getDiagnosticTenantContext } from '@healthai/database'

describe('EquipmentService', () => {
    const mockTenantId = 'test-tenant-123'
    const mockDb = {
        equipment: {
            findMany: vi.fn(),
            findFirst: vi.fn(),
            create: vi.fn(),
            update: vi.fn(),
            delete: vi.fn()
        }
    }

    beforeEach(() => {
        vi.clearAllMocks()
            ; (getDiagnosticTenantContext as any).mockResolvedValue({ db: mockDb })
    })

    afterEach(() => {
        vi.resetAllMocks()
    })

    describe('findMany', () => {
        it('should return all equipment for a tenant', async () => {
            const mockEquipment: Partial<Equipment>[] = [
                {
                    id: 'eq-1',
                    tenantId: mockTenantId,
                    name: 'Analyzer 1',
                    type: 'analyzer',
                    status: 'ACTIVE',
                    isActive: true
                },
                {
                    id: 'eq-2',
                    tenantId: mockTenantId,
                    name: 'X-Ray Machine',
                    type: 'xray',
                    status: 'ACTIVE',
                    isActive: true
                }
            ]

            mockDb.equipment.findMany.mockResolvedValue(mockEquipment)

            const result = await EquipmentService.findMany(mockTenantId)

            expect(result).toEqual(mockEquipment)
            expect(mockDb.equipment.findMany).toHaveBeenCalledWith({
                where: { tenantId: mockTenantId },
                orderBy: { createdAt: 'desc' },
                include: {
                    labTests: { select: { id: true, name: true } },
                    imagingServices: { select: { id: true, name: true } }
                }
            })
        })

        it('should filter equipment by status', async () => {
            const mockEquipment: Partial<Equipment>[] = [
                {
                    id: 'eq-1',
                    tenantId: mockTenantId,
                    name: 'Analyzer 1',
                    type: 'analyzer',
                    status: 'ACTIVE',
                    isActive: true
                }
            ]

            mockDb.equipment.findMany.mockResolvedValue(mockEquipment)

            await EquipmentService.findMany(mockTenantId, { status: 'ACTIVE' })

            expect(mockDb.equipment.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({
                        tenantId: mockTenantId,
                        status: 'ACTIVE'
                    })
                })
            )
        })

        it('should filter equipment by type', async () => {
            await EquipmentService.findMany(mockTenantId, { type: 'analyzer' })

            expect(mockDb.equipment.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({
                        tenantId: mockTenantId,
                        type: 'analyzer'
                    })
                })
            )
        })
    })

    describe('findById', () => {
        it('should return equipment by ID', async () => {
            const mockEquipment: Partial<Equipment> = {
                id: 'eq-1',
                tenantId: mockTenantId,
                name: 'Analyzer 1',
                type: 'analyzer',
                status: 'ACTIVE',
                isActive: true
            }

            mockDb.equipment.findFirst.mockResolvedValue(mockEquipment)

            const result = await EquipmentService.findById(mockTenantId, 'eq-1')

            expect(result).toEqual(mockEquipment)
            expect(mockDb.equipment.findFirst).toHaveBeenCalledWith({
                where: { id: 'eq-1', tenantId: mockTenantId },
                include: {
                    labTests: { select: { id: true, name: true } },
                    imagingServices: { select: { id: true, name: true } }
                }
            })
        })

        it('should return null if equipment not found', async () => {
            mockDb.equipment.findFirst.mockResolvedValue(null)

            const result = await EquipmentService.findById(mockTenantId, 'non-existent')

            expect(result).toBeNull()
        })
    })

    describe('create', () => {
        it('should create equipment with valid data', async () => {
            const createData = {
                name: 'New Analyzer',
                type: 'analyzer',
                manufacturer: 'Siemens',
                status: 'ACTIVE' as const
            }

            const mockCreated: Partial<Equipment> = {
                id: 'eq-new',
                tenantId: mockTenantId,
                ...createData,
                currentLoad: 0,
                maxCapacity: 1,
                isActive: true
            }

            mockDb.equipment.create.mockResolvedValue(mockCreated)

            const result = await EquipmentService.create(mockTenantId, createData)

            expect(result).toEqual(mockCreated)
            expect(mockDb.equipment.create).toHaveBeenCalled()
        })

        it('should throw error if calibration enabled without frequency', async () => {
            const createData = {
                name: 'New Analyzer',
                type: 'analyzer',
                requiresCalibration: true
                // Missing calibrationFrequency
            }

            await expect(
                EquipmentService.create(mockTenantId, createData)
            ).rejects.toThrow('Calibration frequency is required when calibration is enabled')
        })

        it('should throw error if warranty expiry before purchase date', async () => {
            const createData = {
                name: 'New Analyzer',
                type: 'analyzer',
                purchaseDate: new Date('2024-01-01'),
                warrantyExpiry: new Date('2023-01-01') // Before purchase
            }

            await expect(
                EquipmentService.create(mockTenantId, createData)
            ).rejects.toThrow('Warranty expiry cannot be before purchase date')
        })

        it('should set default values correctly', async () => {
            const createData = {
                name: 'New Analyzer',
                type: 'analyzer'
            }

            const mockCreated: Partial<Equipment> = {
                id: 'eq-new',
                tenantId: mockTenantId,
                name: 'New Analyzer',
                type: 'analyzer',
                status: 'ACTIVE',
                currentLoad: 0,
                maxCapacity: 1,
                requiresCalibration: false,
                isActive: true
            }

            mockDb.equipment.create.mockResolvedValue(mockCreated)

            await EquipmentService.create(mockTenantId, createData)

            expect(mockDb.equipment.create).toHaveBeenCalledWith(
                expect.objectContaining({
                    data: expect.objectContaining({
                        status: 'ACTIVE',
                        currentLoad: 0,
                        maxCapacity: 1,
                        requiresCalibration: false,
                        isActive: true
                    })
                })
            )
        })
    })

    describe('update', () => {
        it('should update equipment with valid data', async () => {
            const mockExisting: Partial<Equipment> = {
                id: 'eq-1',
                tenantId: mockTenantId,
                name: 'Old Name',
                type: 'analyzer',
                status: 'ACTIVE',
                isActive: true
            }

            const updateData = {
                name: 'Updated Name',
                status: 'MAINTENANCE' as const
            }

            const mockUpdated: Partial<Equipment> = {
                ...mockExisting,
                ...updateData
            }

            mockDb.equipment.findFirst.mockResolvedValue(mockExisting)
            mockDb.equipment.update.mockResolvedValue(mockUpdated)

            const result = await EquipmentService.update(mockTenantId, 'eq-1', updateData)

            expect(result).toEqual(mockUpdated)
            expect(mockDb.equipment.update).toHaveBeenCalled()
        })

        it('should throw error if equipment not found', async () => {
            mockDb.equipment.findFirst.mockResolvedValue(null)

            await expect(
                EquipmentService.update(mockTenantId, 'non-existent', { name: 'Test' })
            ).rejects.toThrow('Equipment not found')
        })

        it('should throw error if enabling calibration without frequency', async () => {
            const mockExisting: Partial<Equipment> = {
                id: 'eq-1',
                tenantId: mockTenantId,
                name: 'Analyzer',
                type: 'analyzer',
                requiresCalibration: false,
                calibrationFrequency: null
            }

            mockDb.equipment.findFirst.mockResolvedValue(mockExisting)

            await expect(
                EquipmentService.update(mockTenantId, 'eq-1', { requiresCalibration: true })
            ).rejects.toThrow('Calibration frequency is required when calibration is enabled')
        })
    })

    describe('delete', () => {
        it('should delete equipment', async () => {
            const mockExisting: Partial<Equipment> = {
                id: 'eq-1',
                tenantId: mockTenantId,
                name: 'Analyzer',
                type: 'analyzer'
            }

            mockDb.equipment.findFirst.mockResolvedValue(mockExisting)
            mockDb.equipment.delete.mockResolvedValue(mockExisting)

            await EquipmentService.delete(mockTenantId, 'eq-1')

            expect(mockDb.equipment.delete).toHaveBeenCalledWith({
                where: { id: 'eq-1' }
            })
        })

        it('should throw error if equipment not found', async () => {
            mockDb.equipment.findFirst.mockResolvedValue(null)

            await expect(
                EquipmentService.delete(mockTenantId, 'non-existent')
            ).rejects.toThrow('Equipment not found')
        })
    })

    describe('updateLoad', () => {
        it('should increment equipment load', async () => {
            const mockExisting: Partial<Equipment> = {
                id: 'eq-1',
                tenantId: mockTenantId,
                name: 'Analyzer',
                type: 'analyzer',
                currentLoad: 2,
                maxCapacity: 5
            }

            const mockUpdated: Partial<Equipment> = {
                ...mockExisting,
                currentLoad: 3
            }

            mockDb.equipment.findFirst.mockResolvedValue(mockExisting)
            mockDb.equipment.update.mockResolvedValue(mockUpdated)

            const result = await EquipmentService.updateLoad(mockTenantId, 'eq-1', 1)

            expect(result.currentLoad).toBe(3)
            expect(mockDb.equipment.update).toHaveBeenCalledWith({
                where: { id: 'eq-1' },
                data: { currentLoad: 3 }
            })
        })

        it('should decrement equipment load', async () => {
            const mockExisting: Partial<Equipment> = {
                id: 'eq-1',
                tenantId: mockTenantId,
                name: 'Analyzer',
                type: 'analyzer',
                currentLoad: 2,
                maxCapacity: 5
            }

            const mockUpdated: Partial<Equipment> = {
                ...mockExisting,
                currentLoad: 1
            }

            mockDb.equipment.findFirst.mockResolvedValue(mockExisting)
            mockDb.equipment.update.mockResolvedValue(mockUpdated)

            const result = await EquipmentService.updateLoad(mockTenantId, 'eq-1', -1)

            expect(result.currentLoad).toBe(1)
        })

        it('should throw error if load would be negative', async () => {
            const mockExisting: Partial<Equipment> = {
                id: 'eq-1',
                tenantId: mockTenantId,
                name: 'Analyzer',
                type: 'analyzer',
                currentLoad: 0,
                maxCapacity: 5
            }

            mockDb.equipment.findFirst.mockResolvedValue(mockExisting)

            await expect(
                EquipmentService.updateLoad(mockTenantId, 'eq-1', -1)
            ).rejects.toThrow('Equipment load cannot be negative')
        })

        it('should throw error if capacity exceeded', async () => {
            const mockExisting: Partial<Equipment> = {
                id: 'eq-1',
                tenantId: mockTenantId,
                name: 'Analyzer',
                type: 'analyzer',
                currentLoad: 5,
                maxCapacity: 5
            }

            mockDb.equipment.findFirst.mockResolvedValue(mockExisting)

            await expect(
                EquipmentService.updateLoad(mockTenantId, 'eq-1', 1)
            ).rejects.toThrow('Equipment capacity exceeded')
        })
    })

    describe('getCapacityStatus', () => {
        it('should calculate capacity status correctly', async () => {
            const mockEquipment: Partial<Equipment>[] = [
                {
                    id: 'eq-1',
                    tenantId: mockTenantId,
                    name: 'Analyzer 1',
                    type: 'analyzer',
                    currentLoad: 3,
                    maxCapacity: 5,
                    isActive: true
                },
                {
                    id: 'eq-2',
                    tenantId: mockTenantId,
                    name: 'Analyzer 2',
                    type: 'analyzer',
                    currentLoad: 5,
                    maxCapacity: 5,
                    isActive: true
                },
                {
                    id: 'eq-3',
                    tenantId: mockTenantId,
                    name: 'Analyzer 3',
                    type: 'analyzer',
                    currentLoad: 0,
                    maxCapacity: 5,
                    isActive: true
                }
            ]

            mockDb.equipment.findMany.mockResolvedValue(mockEquipment)

            const result = await EquipmentService.getCapacityStatus(mockTenantId)

            expect(result).toEqual({
                total: 3,
                available: 2, // eq-1 and eq-3 are not at capacity
                atCapacity: 1, // eq-2 is at capacity
                utilization: 53.33 // (8/15) * 100
            })
        })

        it('should filter by equipment type', async () => {
            const mockEquipment: Partial<Equipment>[] = [
                {
                    id: 'eq-1',
                    tenantId: mockTenantId,
                    name: 'Analyzer 1',
                    type: 'analyzer',
                    currentLoad: 2,
                    maxCapacity: 5,
                    isActive: true
                }
            ]

            mockDb.equipment.findMany.mockResolvedValue(mockEquipment)

            await EquipmentService.getCapacityStatus(mockTenantId, 'analyzer')

            expect(mockDb.equipment.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({
                        type: 'analyzer',
                        isActive: true
                    })
                })
            )
        })

        it('should handle zero capacity correctly', async () => {
            mockDb.equipment.findMany.mockResolvedValue([])

            const result = await EquipmentService.getCapacityStatus(mockTenantId)

            expect(result).toEqual({
                total: 0,
                available: 0,
                atCapacity: 0,
                utilization: 0
            })
        })
    })

    describe('tenant isolation', () => {
        it('should only access equipment for specified tenant', async () => {
            await EquipmentService.findMany(mockTenantId)

            expect(mockDb.equipment.findMany).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: expect.objectContaining({
                        tenantId: mockTenantId
                    })
                })
            )
        })

        it('should verify tenant ownership before update', async () => {
            const mockExisting: Partial<Equipment> = {
                id: 'eq-1',
                tenantId: mockTenantId,
                name: 'Analyzer'
            }

            mockDb.equipment.findFirst.mockResolvedValue(mockExisting)

            await EquipmentService.update(mockTenantId, 'eq-1', { name: 'Updated' })

            expect(mockDb.equipment.findFirst).toHaveBeenCalledWith(
                expect.objectContaining({
                    where: { id: 'eq-1', tenantId: mockTenantId }
                })
            )
        })
    })
})
