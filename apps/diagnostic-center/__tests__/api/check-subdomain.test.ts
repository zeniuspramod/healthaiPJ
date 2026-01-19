/**
 * Tests for Check Subdomain API Route
 * 
 * Tests verify the refactored implementation using TenantService
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { createTestTenant, setupTestEnvironment } from '@healthai/testing'

// Mock the TenantService
vi.mock('@healthai/services', () => ({
    TenantService: {
        getTenantBySubdomain: vi.fn()
    }
}))

import { TenantService } from '@healthai/services'
import { GET } from '@/app/api/check-subdomain/route'

describe('GET /api/check-subdomain', () => {
    setupTestEnvironment('diagnostic-center')

    beforeEach(() => {
        vi.clearAllMocks()
    })

    describe('Validation', () => {
        it('should return 400 if subdomain is missing', async () => {
            const request = new Request('http://localhost/api/check-subdomain')

            const response = await GET(request as any)
            const data = await response.json()

            expect(response.status).toBe(400)
            expect(data.error).toBe('Subdomain required')
        })
    })

    describe('Subdomain Availability', () => {
        it('should return available=true if subdomain does not exist', async () => {
            const request = new Request('http://localhost/api/check-subdomain?subdomain=newcenter')

            vi.mocked(TenantService.getTenantBySubdomain).mockResolvedValue(null)

            const response = await GET(request as any)
            const data = await response.json()

            expect(response.status).toBe(200)
            expect(data.available).toBe(true)
            expect(data.subdomain).toBe('newcenter')

            expect(TenantService.getTenantBySubdomain).toHaveBeenCalledWith('newcenter')
        })

        it('should return available=false if subdomain already exists', async () => {
            const request = new Request('http://localhost/api/check-subdomain?subdomain=existing')

            const existingTenant = createTestTenant({
                subdomain: 'existing',
                name: 'Existing Center'
            })

            vi.mocked(TenantService.getTenantBySubdomain).mockResolvedValue(existingTenant)

            const response = await GET(request as any)
            const data = await response.json()

            expect(response.status).toBe(200)
            expect(data.available).toBe(false)
            expect(data.subdomain).toBe('existing')

            expect(TenantService.getTenantBySubdomain).toHaveBeenCalledWith('existing')
        })
    })

    describe('Error Handling', () => {
        it('should handle service errors gracefully', async () => {
            const request = new Request('http://localhost/api/check-subdomain?subdomain=test')

            vi.mocked(TenantService.getTenantBySubdomain).mockRejectedValue(new Error('Database error'))

            const response = await GET(request as any)
            const data = await response.json()

            expect(response.status).toBe(500)
            expect(data.error).toBe('Database error')
        })
    })
})
