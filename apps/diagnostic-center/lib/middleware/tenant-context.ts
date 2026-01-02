import { getServerSession } from 'next-auth'
import { authOptions } from '@/auth'

export interface DiagnosticTenantContext {
    tenantId: string
    userId: string
    role: string
    tenantType: string
    subdomain?: string
}

/**
 * Get tenant context from authenticated session
 * Similar to Tenant portal's getTenantContext
 */
export async function getDiagnosticTenantContext(): Promise<DiagnosticTenantContext | null> {
    const session = await getServerSession(authOptions)

    if (!session || !session.user) {
        return null
    }

    const user = session.user as any

    if (!user.tenantId) {
        return null
    }

    // Verify this is a diagnostic center tenant
    if (user.tenantType !== 'diagnostic_center') {
        return null
    }

    return {
        tenantId: user.tenantId,
        userId: user.id,
        role: user.role,
        tenantType: user.tenantType,
        subdomain: user.subdomain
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
