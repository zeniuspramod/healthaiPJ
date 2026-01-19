import { describe, it, expect, beforeEach, vi } from 'vitest'

// Mock dependencies
vi.mock('@healthai/services', async (importOriginal) => {
    const actual = await importOriginal<typeof import('@healthai/services')>()
    return {
        ...actual,
        CrossPortalSessionService: {
            validateSession: vi.fn()
        },
        AuthIdentityService: {
            findIdentity: vi.fn(),
            verifyPassword: vi.fn(),
            updateIdentity: vi.fn()
        },
        UserService: {
            hashPassword: vi.fn()
        },
        // Keep the actual rate limiter implementation for testing
        withRateLimit: actual.withRateLimit,
        RateLimitPresets: actual.RateLimitPresets
    }
})

vi.mock('@healthai/database', () => ({
    getDiagnosticTenantContext: vi.fn(() => ({
        user: {
            update: vi.fn().mockResolvedValue({})
        }
    }))
}))

import { CrossPortalSessionService, AuthIdentityService, UserService } from '@healthai/services'
import { getDiagnosticTenantContext } from '@healthai/database'
import { POST } from '@/app/api/auth/change-password/route'

describe('POST /api/auth/change-password', () => {
    beforeEach(() => {
        vi.clearAllMocks()
    })

    it('should return 401 if no auth token provided', async () => {
        const req = new Request('http://localhost:3002/api/auth/change-password', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                currentPassword: 'oldPass123!',
                newPassword: 'newPass123!'
            })
        })

        const response = await POST(req)
        expect(response.status).toBe(401)
    })

    it('should return 400 if validation fails (weak password)', async () => {
        const req = new Request('http://localhost:3002/api/auth/change-password', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Cookie': 'auth_token=valid-token'
            },
            body: JSON.stringify({
                currentPassword: 'oldPass123!',
                newPassword: 'weak' // Too weak
            })
        })

        vi.mocked(CrossPortalSessionService.validateSession).mockResolvedValue({
            valid: true,
            session: {
                userId: 'user-123',
                email: 'test@example.com',
                role: 'ADMIN',
                tenantId: 'tenant-123'
            }
        } as any)

        const response = await POST(req)
        expect(response.status).toBe(400)

        const body = await response.json()
        expect(body.error).toContain('Password must')
    })

    it('should return 401 if current password is incorrect', async () => {
        const req = new Request('http://localhost:3002/api/auth/change-password', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Cookie': 'auth_token=valid-token'
            },
            body: JSON.stringify({
                currentPassword: 'wrongPassword',
                newPassword: 'NewPass123!'
            })
        })

        vi.mocked(CrossPortalSessionService.validateSession).mockResolvedValue({
            valid: true,
            session: {
                userId: 'user-123',
                email: 'test@example.com',
                role: 'ADMIN',
                tenantId: 'tenant-123'
            }
        } as any)

        vi.mocked(AuthIdentityService.findIdentity).mockResolvedValue({
            id: 'identity-123',
            email: 'test@example.com',
            password: 'hashed-password'
        } as any)

        vi.mocked(AuthIdentityService.verifyPassword).mockResolvedValue(false)

        const response = await POST(req)
        expect(response.status).toBe(401)

        const body = await response.json()
        expect(body.error).toBe('Current password is incorrect')
    })

    it('should successfully change password with valid inputs', async () => {
        const req = new Request('http://localhost:3002/api/auth/change-password', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Cookie': 'auth_token=valid-token'
            },
            body: JSON.stringify({
                currentPassword: 'OldPass123!',
                newPassword: 'NewPass123!'
            })
        })

        vi.mocked(CrossPortalSessionService.validateSession).mockResolvedValue({
            valid: true,
            session: {
                userId: 'user-123',
                email: 'test@example.com',
                role: 'ADMIN',
                tenantId: 'tenant-123'
            }
        } as any)

        vi.mocked(AuthIdentityService.findIdentity).mockResolvedValue({
            id: 'identity-123',
            email: 'test@example.com',
            password: 'hashed-old-password'
        } as any)

        vi.mocked(AuthIdentityService.verifyPassword).mockResolvedValue(true)
        vi.mocked(UserService.hashPassword).mockResolvedValue('hashed-new-password')
        vi.mocked(AuthIdentityService.updateIdentity).mockResolvedValue(undefined as any)

        const response = await POST(req)
        expect(response.status).toBe(200)

        const body = await response.json()
        expect(body.message).toBe('Password changed successfully')
        expect(AuthIdentityService.updateIdentity).toHaveBeenCalledWith(
            'test@example.com',
            { passwordHash: 'hashed-new-password' }
        )
    })

    it('should enforce rate limiting (5 requests per 15 min)', async () => {
        // Note: This test verifies rate limiting is applied
        // The actual rate limiter is tested in the services package
        const req = new Request('http://localhost:3002/api/auth/change-password', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Cookie': 'auth_token=valid-token',
                'x-forwarded-for': '192.168.1.100' // Unique IP for this test
            },
            body: JSON.stringify({
                currentPassword: 'OldPass123!',
                newPassword: 'NewPass123!'
            })
        })

        vi.mocked(CrossPortalSessionService.validateSession).mockResolvedValue({
            valid: true,
            session: {
                userId: 'user-123',
                email: 'test@example.com',
                role: 'ADMIN',
                tenantId: 'tenant-123'
            }
        } as any)

        vi.mocked(AuthIdentityService.findIdentity).mockResolvedValue({
            id: 'identity-123',
            email: 'test@example.com',
            password: 'hashed-password'
        } as any)

        vi.mocked(AuthIdentityService.verifyPassword).mockResolvedValue(true)
        vi.mocked(UserService.hashPassword).mockResolvedValue('hashed-new-password')
        vi.mocked(AuthIdentityService.updateIdentity).mockResolvedValue(undefined as any)

        // Make 5 successful requests
        for (let i = 0; i < 5; i++) {
            const response = await POST(new Request(req.url, {
                method: req.method,
                headers: req.headers,
                body: JSON.stringify({
                    currentPassword: 'OldPass123!',
                    newPassword: 'NewPass123!'
                })
            }))
            expect(response.status).toBe(200)
        }

        // 6th request should be rate limited
        const response = await POST(new Request(req.url, {
            method: req.method,
            headers: req.headers,
            body: JSON.stringify({
                currentPassword: 'OldPass123!',
                newPassword: 'NewPass123!'
            })
        }))

        expect(response.status).toBe(429)

        const body = await response.json()
        expect(body.error).toContain('Too many')
        expect(response.headers.get('Retry-After')).toBeTruthy()
        expect(response.headers.get('X-RateLimit-Limit')).toBe('5')
        expect(response.headers.get('X-RateLimit-Remaining')).toBe('0')
    })
})
