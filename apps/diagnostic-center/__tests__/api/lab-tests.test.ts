/**
 * Tests for Lab Tests API Route
 *
 * Verifies GET and POST functionality for Lab Tests reference data.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { NextRequest, NextResponse } from 'next/server'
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
import { GET, POST } from '@/app/api/lab-tests/route'

describe('Lab Tests API', () => {
    const mockDb = {
        labTest: {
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

    describe('GET /api/lab-tests', () => {
        it('should return 401 if not authenticated', async () => {
            vi.mocked(getCurrentUser).mockResolvedValue(null)
            const request = new NextRequest('http://localhost/api/lab-tests')
            const response = await GET(request)
            expect(response.status).toBe(401)
        })

        it('should fetch lab tests for the tenant', async () => {
            const mockTests = [
                { id: '1', name: 'CBC', code: 'LAB001' },
                { id: '2', name: 'Lipid Profile', code: 'LAB002' },
            ]
            mockDb.labTest.findMany.mockResolvedValue(mockTests)

            const request = new NextRequest('http://localhost/api/lab-tests')
            const response = await GET(request)
            const data = await response.json()

            expect(response.status).toBe(200)
            expect(data).toEqual(mockTests)
            expect(mockDb.labTest.findMany).toHaveBeenCalledWith(expect.objectContaining({
                where: { tenantId: mockUser.tenantId }
            }))
        })
    })

    describe('POST /api/lab-tests', () => {
        const validPayload = {
            code: 'TEST001',
            name: 'Test Name',
            category: 'PATHOLOGY',
            mrp: 500
        }

        it('should return 400 if required fields are missing', async () => {
            const request = new NextRequest('http://localhost/api/lab-tests', {
                method: 'POST',
                body: JSON.stringify({ name: 'Only Name' })
            })
            const response = await POST(request)
            expect(response.status).toBe(400)
        })

        it('should create a lab test successfully', async () => {
            mockDb.labTest.create.mockResolvedValue({ id: 'new-1', ...validPayload })

            const request = new NextRequest('http://localhost/api/lab-tests', {
                method: 'POST',
                body: JSON.stringify(validPayload)
            })
            const response = await POST(request)
            const data = await response.json()

            expect(response.status).toBe(201)
            expect(data.code).toBe(validPayload.code)
            expect(mockDb.labTest.create).toHaveBeenCalledWith(expect.objectContaining({
                data: expect.objectContaining({
                    tenantId: mockUser.tenantId,
                    code: validPayload.code
                })
            }))
        })
    })
})
