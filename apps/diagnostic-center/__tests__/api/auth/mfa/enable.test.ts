/**
 * Tests for MFA Enable API Route
 * 
 * Following SAFE guidelines: Test current behavior BEFORE refactoring
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import {
    mockManagementDb,
    mockSession,
    createTestAuthIdentity,
    createMockRequest,
    setupTestEnvironment
} from '@healthai/testing'

// Mock the services
vi.mock('@healthai/services', () => ({
    CrossPortalSessionService: {
        validateSession: vi.fn()
    },
    MfaService: {
        verifyToken: vi.fn()
    }
}))

// Import after mocking
import { CrossPortalSessionService, MfaService } from '@healthai/services'
import { POST } from '@/app/api/auth/mfa/enable/route'

describe('POST /api/auth/mfa/enable', () => {
    setupTestEnvironment('diagnostic-center')

    const mockAuthToken = 'valid-auth-token'
    const mockEmail = 'test@example.com'
    const mockSecret = 'JBSWY3DPEHPK3PXP'
    const mockToken = '123456'

    beforeEach(() => {
        vi.clearAllMocks()
    })

    describe('Authentication', () => {
        it('should return 401 if no auth token provided', async () => {
            const request = new Request('http://localhost/api/auth/mfa/enable', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token: mockToken, secret: mockSecret })
            })

            const response = await POST(request as any)
            const data = await response.json()

            expect(response.status).toBe(401)
            expect(data.error).toBe('Unauthorized')
        })

        it('should return 401 if session is invalid', async () => {
            const request = new Request('http://localhost/api/auth/mfa/enable', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Cookie': `auth_token=${mockAuthToken}`
                },
                body: JSON.stringify({ token: mockToken, secret: mockSecret })
            })

            vi.mocked(CrossPortalSessionService.validateSession).mockResolvedValue(null)

            const response = await POST(request as any)
            const data = await response.json()

            expect(response.status).toBe(401)
            expect(data.error).toBe('Invalid session')
        })
    })

    describe('Validation', () => {
        beforeEach(() => {
            vi.mocked(CrossPortalSessionService.validateSession).mockResolvedValue(
                mockSession({ email: mockEmail })
            )
        })

        it('should return 400 if token is missing', async () => {
            const request = new Request('http://localhost/api/auth/mfa/enable', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Cookie': `auth_token=${mockAuthToken}`
                },
                body: JSON.stringify({ secret: mockSecret })
            })

            const response = await POST(request as any)
            const data = await response.json()

            expect(response.status).toBe(400)
            expect(data.error).toBe('Missing token or secret')
        })

        it('should return 400 if secret is missing', async () => {
            const request = new Request('http://localhost/api/auth/mfa/enable', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Cookie': `auth_token=${mockAuthToken}`
                },
                body: JSON.stringify({ token: mockToken })
            })

            const response = await POST(request as any)
            const data = await response.json()

            expect(response.status).toBe(400)
            expect(data.error).toBe('Missing token or secret')
        })

        it('should return 400 if verification code is invalid', async () => {
            const request = new Request('http://localhost/api/auth/mfa/enable', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Cookie': `auth_token=${mockAuthToken}`
                },
                body: JSON.stringify({ token: mockToken, secret: mockSecret })
            })

            vi.mocked(MfaService.verifyToken).mockReturnValue(false)

            const response = await POST(request as any)
            const data = await response.json()

            expect(response.status).toBe(400)
            expect(data.error).toBe('Invalid verification code')
        })
    })

    describe('MFA Enable', () => {
        beforeEach(() => {
            vi.mocked(CrossPortalSessionService.validateSession).mockResolvedValue(
                mockSession({ email: mockEmail })
            )
            vi.mocked(MfaService.verifyToken).mockReturnValue(true)
        })

        it('should enable MFA successfully', async () => {
            const request = new Request('http://localhost/api/auth/mfa/enable', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Cookie': `auth_token=${mockAuthToken}`
                },
                body: JSON.stringify({ token: mockToken, secret: mockSecret })
            })

            const mockAuthIdentity = createTestAuthIdentity({
                email: mockEmail,
                mfaEnabled: false
            })

            mockManagementDb.authIdentity.update.mockResolvedValue({
                ...mockAuthIdentity,
                mfaEnabled: true,
                mfaSecret: mockSecret,
                mfaMethod: 'TOTP'
            })

            const response = await POST(request as any)
            const data = await response.json()

            expect(response.status).toBe(200)
            expect(data.success).toBe(true)

            // Verify database was updated
            expect(mockManagementDb.authIdentity.update).toHaveBeenCalledWith({
                where: { email: mockEmail },
                data: {
                    mfaEnabled: true,
                    mfaSecret: mockSecret,
                    mfaMethod: 'TOTP'
                }
            })
        })

        it('should handle database errors gracefully', async () => {
            const request = new Request('http://localhost/api/auth/mfa/enable', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Cookie': `auth_token=${mockAuthToken}`
                },
                body: JSON.stringify({ token: mockToken, secret: mockSecret })
            })

            mockManagementDb.authIdentity.update.mockRejectedValue(
                new Error('Database error')
            )

            const response = await POST(request as any)
            const data = await response.json()

            expect(response.status).toBe(500)
            expect(data.error).toBe('Internal Server Error')
        })
    })
})
