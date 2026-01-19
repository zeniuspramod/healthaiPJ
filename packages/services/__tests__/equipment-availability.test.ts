import { describe, it, expect, beforeEach, vi } from 'vitest'
import { EquipmentService } from '../diagnostic/equipment-service'

// Mock the database context
vi.mock('@healthai/database', () => ({
    getDiagnosticTenantContext: vi.fn()
}))

import { getDiagnosticTenantContext } from '@healthai/database'

describe('EquipmentService - Availability Tracking', () => {
    const mockTenantId = 'test-tenant-123'
    const mockDb = {
        equipment: {
            findFirst: vi.fn(),
            findMany: vi.fn(),
            update: vi.fn()
        }
    }

    beforeEach(() => {
        vi.clearAllMocks()
            ; (getDiagnosticTenantContext as any).mockResolvedValue({ db: mockDb })
    })

    describe('setAvailability', () => {
        it('should set equipment availability hours', async () => {
            const mockEquipment = {
                id: 'eq-1',
                tenantId: mockTenantId,
                name: 'Analyzer',
                type: 'analyzer',
                availableFrom: null,
                availableTo: null
            }

            const availabilityData = {
                availableFrom: '08:00',
                availableTo: '20:00',
                maintenanceSlots: ['12:00-12:30']
            }

            mockDb.equipment.findFirst.mockResolvedValue(mockEquipment)
            mockDb.equipment.update.mockResolvedValue({
                ...mockEquipment,
                ...availabilityData
            })

            const result = await EquipmentService.setAvailability(
                mockTenantId,
                'eq-1',
                availabilityData
            )

            expect(result.availableFrom).toBe('08:00')
            expect(result.availableTo).toBe('20:00')
            expect(mockDb.equipment.update).toHaveBeenCalledWith({
                where: { id: 'eq-1' },
                data: expect.objectContaining(availabilityData)
            })
        })

        it('should throw error if available to is before available from', async () => {
            const mockEquipment = {
                id: 'eq-1',
                tenantId: mockTenantId
            }

            mockDb.equipment.findFirst.mockResolvedValue(mockEquipment)

            await expect(
                EquipmentService.setAvailability(mockTenantId, 'eq-1', {
                    availableFrom: '20:00',
                    availableTo: '08:00' // Invalid: before availableFrom
                })
            ).rejects.toThrow('Available to time must be after available from time')
        })
    })

    describe('checkAvailability', () => {
        it('should return true for available equipment', async () => {
            const mockEquipment = {
                id: 'eq-1',
                tenantId: mockTenantId,
                isActive: true,
                status: 'ACTIVE',
                availableFrom: '08:00',
                availableTo: '20:00',
                maintenanceSlots: [],
                currentLoad: 2,
                maxCapacity: 5
            }

            mockDb.equipment.findFirst.mockResolvedValue(mockEquipment)

            const isAvailable = await EquipmentService.checkAvailability(
                mockTenantId,
                'eq-1',
                new Date('2024-01-15'),
                '10:00'
            )

            expect(isAvailable).toBe(true)
        })

        it('should return false if equipment is inactive', async () => {
            const mockEquipment = {
                id: 'eq-1',
                tenantId: mockTenantId,
                isActive: false,
                status: 'ACTIVE'
            }

            mockDb.equipment.findFirst.mockResolvedValue(mockEquipment)

            const isAvailable = await EquipmentService.checkAvailability(
                mockTenantId,
                'eq-1',
                new Date('2024-01-15'),
                '10:00'
            )

            expect(isAvailable).toBe(false)
        })

        it('should return false if outside availability hours', async () => {
            const mockEquipment = {
                id: 'eq-1',
                tenantId: mockTenantId,
                isActive: true,
                status: 'ACTIVE',
                availableFrom: '08:00',
                availableTo: '20:00',
                maintenanceSlots: [],
                currentLoad: 0,
                maxCapacity: 5
            }

            mockDb.equipment.findFirst.mockResolvedValue(mockEquipment)

            const isAvailable = await EquipmentService.checkAvailability(
                mockTenantId,
                'eq-1',
                new Date('2024-01-15'),
                '22:00' // After closing time
            )

            expect(isAvailable).toBe(false)
        })

        it('should return false if in maintenance slot', async () => {
            const mockEquipment = {
                id: 'eq-1',
                tenantId: mockTenantId,
                isActive: true,
                status: 'ACTIVE',
                availableFrom: '08:00',
                availableTo: '20:00',
                maintenanceSlots: ['12:00-12:30', '18:00-18:30'],
                currentLoad: 0,
                maxCapacity: 5
            }

            mockDb.equipment.findFirst.mockResolvedValue(mockEquipment)

            const isAvailable = await EquipmentService.checkAvailability(
                mockTenantId,
                'eq-1',
                new Date('2024-01-15'),
                '12:15' // During maintenance
            )

            expect(isAvailable).toBe(false)
        })

        it('should return false if at capacity', async () => {
            const mockEquipment = {
                id: 'eq-1',
                tenantId: mockTenantId,
                isActive: true,
                status: 'ACTIVE',
                availableFrom: '08:00',
                availableTo: '20:00',
                maintenanceSlots: [],
                currentLoad: 5,
                maxCapacity: 5 // At capacity
            }

            mockDb.equipment.findFirst.mockResolvedValue(mockEquipment)

            const isAvailable = await EquipmentService.checkAvailability(
                mockTenantId,
                'eq-1',
                new Date('2024-01-15'),
                '10:00'
            )

            expect(isAvailable).toBe(false)
        })
    })

    describe('getAvailableEquipment', () => {
        it('should return only available equipment', async () => {
            const mockEquipment = [
                {
                    id: 'eq-1',
                    tenantId: mockTenantId,
                    type: 'analyzer',
                    isActive: true,
                    status: 'ACTIVE',
                    availableFrom: '08:00',
                    availableTo: '20:00',
                    maintenanceSlots: [],
                    currentLoad: 2,
                    maxCapacity: 5
                },
                {
                    id: 'eq-2',
                    tenantId: mockTenantId,
                    type: 'analyzer',
                    isActive: true,
                    status: 'ACTIVE',
                    availableFrom: '08:00',
                    availableTo: '20:00',
                    maintenanceSlots: [],
                    currentLoad: 5,
                    maxCapacity: 5 // At capacity
                },
                {
                    id: 'eq-3',
                    tenantId: mockTenantId,
                    type: 'analyzer',
                    isActive: false, // Inactive
                    status: 'ACTIVE'
                }
            ]

            mockDb.equipment.findMany.mockResolvedValue(mockEquipment)
            mockDb.equipment.findFirst.mockImplementation(({ where }) => {
                return Promise.resolve(mockEquipment.find(e => e.id === where.id))
            })

            const available = await EquipmentService.getAvailableEquipment(
                mockTenantId,
                'analyzer',
                new Date('2024-01-15'),
                '10:00'
            )

            // Only eq-1 should be available
            expect(available).toHaveLength(1)
            expect(available[0].id).toBe('eq-1')
        })
    })
})
