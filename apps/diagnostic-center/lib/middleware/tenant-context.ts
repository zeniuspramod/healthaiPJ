import { getCurrentUser } from '@/lib/auth'

export interface DiagnosticTenantContext {
    tenantId: string
    userId: string
    role: string
}

/**
 * Get tenant context from authenticated session
 */
export async function getDiagnosticTenantContext(): Promise<DiagnosticTenantContext | null> {
    const user = await getCurrentUser()

    if (!user || !user.tenantId) {
        return null
    }

    return {
        tenantId: user.tenantId,
        userId: user.id || '',
        role: user.role || 'staff'
    }
}

/**
 * Validate that a resource belongs to the authenticated user's tenant
 */
export async function validateTenantAccess(resourceTenantId: string): Promise<boolean> {
    const context = await getDiagnosticTenantContext()

    if (!context) {
        return false
    }

    return context.tenantId === resourceTenantId
}

/**
 * Require tenant context or throw error
 * Useful for API routes that must have tenant context
 */
export async function requireTenantContext(): Promise<DiagnosticTenantContext> {
    const context = await getDiagnosticTenantContext()

    if (!context) {
        throw new Error('Tenant context required')
    }

    return context
}
