/**
 * Service Mocks
 * 
 * Mock implementations of common services for testing.
 */

import { vi } from 'vitest'

/**
 * Mock UserResolverService
 */
export const mockUserResolverService = {
    resolveUser: vi.fn(),
    getUserProfile: vi.fn(),
    validateSession: vi.fn(),
}

/**
 * Mock TenantService
 */
export const mockTenantService = {
    findById: vi.fn(),
    findBySubdomain: vi.fn(),
    getBillingProfile: vi.fn(),
    findAllDiagnosticTenants: vi.fn(),
}

/**
 * Mock AuthService
 */
export const mockAuthService = {
    enableMFA: vi.fn(),
    disableMFA: vi.fn(),
    getMFAStatus: vi.fn(),
    verifyMFAToken: vi.fn(),
}

/**
 * Mock IntegrationService
 */
export const mockIntegrationService = {
    getTemplate: vi.fn(),
    getAssignedIntegrations: vi.fn(),
    configureIntegration: vi.fn(),
}
