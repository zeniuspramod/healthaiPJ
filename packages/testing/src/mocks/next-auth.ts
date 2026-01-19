/**
 * NextAuth Mocks
 * 
 * Mock NextAuth session and authentication for testing.
 */

import { vi } from 'vitest'

/**
 * Mock NextAuth session
 * 
 * @example
 * ```typescript
 * import { mockSession } from '@healthai/testing/mocks'
 * 
 * const session = mockSession({
 *   userId: 'user-1',
 *   tenantId: 'tenant-1',
 *   role: 'admin',
 * })
 * ```
 */
export function mockSession(overrides?: Partial<{
    userId: string
    tenantId: string
    email: string
    role: string
    portal: string
}>) {
    return {
        user: {
            id: overrides?.userId || 'test-user-id',
            email: overrides?.email || 'test@example.com',
            role: overrides?.role || 'admin',
        },
        userId: overrides?.userId || 'test-user-id',
        tenantId: overrides?.tenantId || 'test-tenant-id',
        portal: overrides?.portal || 'diagnostic-center',
        expires: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    }
}

/**
 * Mock auth() function from NextAuth v5
 */
export const mockAuth = vi.fn()

/**
 * Mock getServerSession function from NextAuth v4
 */
export const mockGetServerSession = vi.fn()
