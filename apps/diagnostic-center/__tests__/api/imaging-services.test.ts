/**
 * Tests for Imaging Services API Route
 *
 * Verifies GET and POST functionality for Imaging Services reference data.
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
import { GET, POST } from '@/app/api/imaging/route'

describe('Imaging Services API', () => {
    const mockDb = {
        imagingService: {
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

    describe('GET /api/imaging', () => {
        it('should return 401 if not authenticated', async () => {
            vi.mocked(getCurrentUser).mockResolvedValue(null)
            const request = new NextRequest('http://localhost/api/imaging')
            const response = await GET(request)
            expect(response.status).toBe(401)
        })

        it('should fetch imaging services for the tenant', async () => {
            const mockServices = [
                { id: '1', name: 'X-Ray Chest', code: 'IMG001' },
                { id: '2', name: 'MRI Brain', code: 'IMG002' },
            ]
            mockDb.imagingService.findMany.mockResolvedValue(mockServices)

            const request = new NextRequest('http://localhost/api/imaging')
            const response = await GET(request)
            const data = await response.json()

            expect(response.status).toBe(200)
            expect(data).toEqual(mockServices)
            expect(mockDb.imagingService.findMany).toHaveBeenCalledWith(expect.objectContaining({
                where: { tenantId: mockUser.tenantId }
            }))
        })
    })

    describe('POST /api/imaging', () => {
        const validPayload = {
            code: 'IMG-NEW',
            name: 'CT Scan',
            category: 'RADIOLOGY',
            mrp: 2000,
            duration: 30
        }

        it('should return 400 if required fields are missing', async () => {
            const request = new NextRequest('http://localhost/api/imaging', {
                method: 'POST',
                body: JSON.stringify({ name: 'Only Name' })
            })
            const response = await POST(request)
            expect(response.status).toBe(400)
        })

        it('should create an imaging service successfully', async () => {
            mockDb.imagingService.create.mockResolvedValue({ id: 'new-1', ...validPayload })

            const request = new NextRequest('http://localhost/api/imaging', {
                method: 'POST',
                body: JSON.stringify(validPayload)
            })
            const response = await POST(request)
            const data = await response.json()

            expect(response.status).toBe(201)
            expect(data.code).toBe(validPayload.code)
            expect(mockDb.imagingService.create).toHaveBeenCalledWith(expect.objectContaining({
                data: expect.objectContaining({
                    tenantId: mockUser.tenantId,
                    code: validPayload.code
                })
            }))
        })
    })
})
