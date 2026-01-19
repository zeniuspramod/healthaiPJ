/**
 * Tests for Equipment API Route
 *
 * Verifies GET and POST functionality for Equipment reference data.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { createTestUser } from '@healthai/testing'

// Mocks
vi.mock('@/lib/auth', () => ({
    getCurrentUser: vi.fn(),
}))

vi.mock('@healthai/database', () => ({
    getDiagnosticTenantContext: vi.fn(),
}))

import { getCurrentUser } from '@/lib/auth'
import { getDiagnosticTenantContext } from '@healthai/database'
import { GET, POST } from '@/app/api/equipment/route'

describe('Equipment API', () => {
    const mockDb = {
        equipment: {
            findMany: vi.fn(),
            create: vi.fn(),
        },
    }

    const mockUser = {
        id: 'user-123',
        tenantId: 'tenant-123',
    }

    beforeEach(() => {
        vi.clearAllMocks()
        vi.mocked(getCurrentUser).mockResolvedValue(mockUser as any)
        vi.mocked(getDiagnosticTenantContext).mockResolvedValue({ db: mockDb } as any)
    })

    describe('GET /api/equipment', () => {
        it('should return 401 if not authenticated', async () => {
            vi.mocked(getCurrentUser).mockResolvedValue(null)
            const request = new NextRequest('http://localhost/api/equipment')
            const response = await GET(request)
            expect(response.status).toBe(401)
        })

        it('should fetch equipment for the tenant', async () => {
            const mockEquipment = [
                { id: '1', name: 'Analyzer', type: 'LAB' },
                { id: '2', name: 'Scanner', type: 'IMAGING' },
            ]
            mockDb.equipment.findMany.mockResolvedValue(mockEquipment)

            const request = new NextRequest('http://localhost/api/equipment')
            const response = await GET(request)
            const data = await response.json()

            expect(response.status).toBe(200)
            expect(data).toEqual(mockEquipment)
            expect(mockDb.equipment.findMany).toHaveBeenCalledWith(expect.objectContaining({
                where: { tenantId: mockUser.tenantId }
            }))
        })
    })

    describe('POST /api/equipment', () => {
        const validPayload = {
            name: 'New Analyzer',
            type: 'LAB',
            manufacturer: 'Roche',
            purchaseDate: '2025-01-01T00:00:00.000Z'
        }

        it('should return 400 if required fields are missing', async () => {
            const request = new NextRequest('http://localhost/api/equipment', {
                method: 'POST',
                body: JSON.stringify({ name: 'Only Name' }) // Missing type
            })
            const response = await POST(request)
            expect(response.status).toBe(400)
        })

        it('should create equipment successfully with date conversion', async () => {
            mockDb.equipment.create.mockResolvedValue({ id: 'new-1', ...validPayload })

            const request = new NextRequest('http://localhost/api/equipment', {
                method: 'POST',
                body: JSON.stringify(validPayload)
            })
            const response = await POST(request)
            const data = await response.json()
            if (response.status !== 201) {
                console.error('Test Failed - Response:', data)
            }

            expect(response.status).toBe(201)
            expect(data.name).toBe(validPayload.name)

            // Verify date handling
            const creatingArgs = mockDb.equipment.create.mock.calls[0][0]
            expect(creatingArgs.data.purchaseDate).toBeInstanceOf(Date)
            expect(creatingArgs.data.purchaseDate.toISOString()).toBe(validPayload.purchaseDate)
        })
    })
}) // Added missing brace from previous snippet
