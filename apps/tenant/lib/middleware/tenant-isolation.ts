/**
 * Platform-Compatible Tenant Isolation Middleware
 * Uses the healthai-platform's unified database context system
 */

import { auth } from '@/auth'
import { NextResponse } from 'next/server'
import { managementDb } from '@healthai/database'

export interface TenantContext {
    tenantId: string
    userId: string
    role: string
    databaseStrategy: 'shared' | 'isolated'
    requiresTenantFilter: boolean
}

/**
 * Extract tenant context from the authenticated session using platform auth
 */
export async function getPlatformTenantContext(): Promise<TenantContext | null> {
    const session = await auth()

    if (!session || !session.user) {
        return null
    }

    // Super admins don't have a tenant context
    if (session.user.role === 'super_admin') {
        return null
    }

    if (!session.user.tenantId) {
        return null
    }

    // Get tenant info from management database to determine strategy
    const tenant = await managementDb.tenant.findUnique({
        where: { id: session.user.tenantId },
        select: { deploymentModel: true }
    })

    const deploymentModel = tenant?.deploymentModel || 'shared'

    return {
        tenantId: session.user.tenantId,
        userId: session.user.id,
        role: session.user.role,
        databaseStrategy: deploymentModel as 'shared' | 'isolated',
        requiresTenantFilter: deploymentModel === 'shared',
    }
}

/**
 * Validate that a resource belongs to the authenticated user's tenant
 */
export async function validateTenantAccess(resourceTenantId: string): Promise<boolean> {
    const context = await getPlatformTenantContext()

    if (!context) {
        return false
    }

    return context.tenantId === resourceTenantId
}

/**
 * Platform-compatible middleware to enforce tenant isolation on API routes
 */
export async function enforcePlatformTenantIsolation() {
    const session = await auth()

    if (!session || !session.user) {
        return {
            error: NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }, { status: 401 }),
            context: null,
        }
    }

    // Super admins bypass tenant isolation
    if (session.user.role === 'super_admin') {
        return {
            error: null,
            context: null, // No tenant context for super admins
        }
    }

    if (!session.user.tenantId) {
        return {
            error: NextResponse.json(
                { error: { code: 'FORBIDDEN', message: 'No tenant associated with user' } },
                { status: 403 }
            ),
            context: null,
        }
    }

    // Verify tenant exists and is active using platform management database
    const tenant = await managementDb.tenant.findUnique({
        where: { id: session.user.tenantId },
        select: { id: true, status: true, deploymentModel: true }
    })

    if (!tenant) {
        return {
            error: NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Tenant not found' } }, { status: 403 }),
            context: null,
        }
    }

    if (tenant.status !== 'active') {
        return {
            error: NextResponse.json({ error: { code: 'FORBIDDEN', message: 'Tenant account is inactive' } }, { status: 403 }),
            context: null,
        }
    }

    const context: TenantContext = {
        tenantId: session.user.tenantId,
        userId: session.user.id,
        role: session.user.role,
        databaseStrategy: tenant.deploymentModel as 'shared' | 'isolated',
        requiresTenantFilter: tenant.deploymentModel === 'shared',
    }

    return { error: null, context }
}

/**
 * Higher-order function to protect API routes with platform tenant isolation
 */
export function withPlatformTenantIsolation(handler: (request: Request, context: any) => Promise<Response>) {
    return async (request: Request, routeContext?: any) => {
        const { error, context } = await enforcePlatformTenantIsolation()

        if (error) {
            return error
        }

        // Add tenant context to route context
        return handler(request, { ...routeContext, tenantContext: context })
    }
}

/**
 * Log security violation when cross-tenant access is attempted
 */
export async function logSecurityViolation(userId: string, attemptedTenantId: string, resourceType: string, resourceId: string) {
    console.error('SECURITY VIOLATION: Cross-tenant access attempt', {
        userId,
        attemptedTenantId,
        resourceType,
        resourceId,
        timestamp: new Date().toISOString(),
    })

    // TODO: Integrate with platform audit service
    // const auditService = getAuditService()
    // await auditService.logSecurityEvent({
    //     userId,
    //     tenantId: attemptedTenantId,
    //     eventType: 'cross_tenant_access_attempt',
    //     severity: 'high',
    //     metadata: { resourceType, resourceId }
    // })
}

/**
 * Helper to add tenant filter to database queries
 * Works with platform database context system
 */
export function addTenantFilter(context: TenantContext | null, where: any = {}) {
    if (!context) {
        return where
    }

    // Only add tenant filter for shared databases
    if (context.requiresTenantFilter) {
        return {
            ...where,
            tenantId: context.tenantId,
        }
    }

    // For isolated databases, no tenant filter needed
    return where
}

// Import getTenantContext from platform database package
import { getTenantContext as platformGetTenantContext } from '@healthai/database'

/**
 * Get platform database client for a tenant
 * Uses the platform's getTenantContext function
 */
export async function getPlatformTenantDatabase(tenantId: string) {
    const { db } = await platformGetTenantContext(tenantId)
    return db
}

/**
 * Extract tenant context from request headers (set by middleware)
 */
export function getTenantContextFromHeaders(request: Request): TenantContext | null {
    const headers = request.headers
    const tenantId = headers.get('x-tenant-id')
    const userId = headers.get('x-user-id')
    const role = headers.get('x-user-role')

    if (!tenantId || !userId || !role) {
        return null
    }

    return {
        tenantId,
        userId,
        role,
        databaseStrategy: 'shared', // Default - could be enhanced to detect from headers
        requiresTenantFilter: true,
    }
}

/**
 * Backward compatibility wrapper for existing code
 */
export const getTenantContext = getPlatformTenantContext
export const enforceTenantIsolation = enforcePlatformTenantIsolation
export const withTenantIsolation = withPlatformTenantIsolation
export const getTenantPrismaClient = getPlatformTenantDatabase
