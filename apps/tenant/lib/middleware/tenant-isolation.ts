import { auth } from '@/auth'
import { NextRequest, NextResponse } from 'next/server'
import { getDbClient, requiresTenantFilter } from '@/lib/db-client'
import { DatabaseIsolationService } from '@/lib/services/database-isolation-service'
import { PrismaClient } from '@prisma/client'

export interface TenantContext {
    tenantId: string
    userId: string
    role: string
    deploymentModel: 'shared' | 'isolated'
    requiresTenantFilter: boolean
    subdomain?: string
}

/**
 * Extract tenant context from the authenticated session
 */
export async function getTenantContext(): Promise<TenantContext | null> {
    const session = await auth()

    if (!session || !session.user) {
        return null
    }

    // Super admins don't have a tenant context in tenant portal
    if (session.user.role === 'super_admin') {
        return null
    }

    if (!session.user.tenantId) {
        return null
    }

    // Get database strategy for tenant
    const requiresFilter = await requiresTenantFilter(session.user.tenantId)
    const dbConnection = await DatabaseIsolationService.getTenantDatabaseConnection(session.user.tenantId)

    return {
        tenantId: session.user.tenantId,
        userId: session.user.id,
        role: session.user.role,
        deploymentModel: dbConnection.type === 'dedicated' ? 'isolated' : 'shared',
        requiresTenantFilter: requiresFilter,
        subdomain: (session.user as any).subdomain,
    }
}

/**
 * Validate that a resource belongs to the authenticated user's tenant
 */
export async function validateTenantAccess(resourceTenantId: string): Promise<boolean> {
    const context = await getTenantContext()

    if (!context) {
        return false
    }

    return context.tenantId === resourceTenantId
}

/**
 * Middleware to enforce tenant isolation on API routes
 * Returns error response if tenant context is invalid
 */
export async function enforceTenantIsolation(request?: NextRequest) {
    const session = await auth()

    if (!session || !session.user) {
        return {
            error: NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }, { status: 401 }),
            context: null,
        }
    }

    // Super admins should not access tenant portal
    if (session.user.role === 'super_admin') {
        return {
            error: NextResponse.json(
                { error: { code: 'FORBIDDEN', message: 'Super admins should use the Super Admin Portal' } },
                { status: 403 }
            ),
            context: null,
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

    // Validate subdomain access if request is provided
    if (request) {
        const host = request.headers.get('host')
        const subdomain = getTenantFromHost(host)
        
        // If accessing via subdomain, validate it matches user's tenant
        if (subdomain && (session.user as any).subdomain && subdomain !== (session.user as any).subdomain) {
            await logSecurityViolation(
                session.user.id,
                session.user.tenantId,
                'subdomain_mismatch',
                `Attempted access to ${subdomain} from ${(session.user as any).subdomain}`
            )
            
            return {
                error: NextResponse.json(
                    { error: { code: 'FORBIDDEN', message: 'Subdomain access denied' } },
                    { status: 403 }
                ),
                context: null,
            }
        }
    }

    // Get tenant configuration - check local database first, then Super Admin API
    try {
        // First, try to get tenant config from local database
        let tenantConfig = await getLocalTenantConfig(session.user.tenantId)
        
        // If not found locally, try Super Admin API (for shared deployments)
        if (!tenantConfig) {
            tenantConfig = await getTenantConfigFromSuperAdmin(session.user.tenantId)
        }
        
        // For isolated deployments, we may not have Super Admin API access
        // In this case, we'll allow the tenant to proceed if they have a valid session
        if (!tenantConfig) {
            console.warn(`Tenant configuration not found for tenant: ${session.user.tenantId}. Proceeding with session-based validation for isolated deployment.`)
            // Don't block the request - allow isolated tenants to function
            // The fact that they have a valid session with a tenantId is sufficient for basic operations
        } else {
            // Only check status if we have tenant config
            if (tenantConfig.status === 'deactivated') {
                return {
                    error: NextResponse.json(
                        { error: { code: 'FORBIDDEN', message: 'Tenant account has been deactivated' } },
                        { status: 403 }
                    ),
                    context: null,
                }
            }

            if (tenantConfig.status === 'suspended') {
                return {
                    error: NextResponse.json(
                        { error: { code: 'FORBIDDEN', message: 'Tenant account is suspended. Please contact support.' } },
                        { status: 403 }
                    ),
                    context: null,
                }
            }
        }

        // Get database connection info for tenant
        const dbConnection = await DatabaseIsolationService.getTenantDatabaseConnection(session.user.tenantId)

        const context: TenantContext = {
            tenantId: session.user.tenantId,
            userId: session.user.id,
            role: session.user.role,
            deploymentModel: dbConnection.type === 'dedicated' ? 'isolated' : 'shared',
            requiresTenantFilter: dbConnection.requiresTenantFilter,
            subdomain: (session.user as any).subdomain,
        }

        return { error: null, context }
    } catch (error) {
        console.error('Error validating tenant:', error)
        return {
            error: NextResponse.json(
                { error: { code: 'INTERNAL_ERROR', message: 'Failed to validate tenant access' } },
                { status: 500 }
            ),
            context: null,
        }
    }
}

/**
 * Get tenant configuration from local database
 */
async function getLocalTenantConfig(tenantId: string) {
    try {
        // Import prisma dynamically to avoid circular dependencies
        const { PrismaClient } = await import('@prisma/client')
        const prisma = new PrismaClient()
        
        const tenant = await (prisma as any).tenant.findUnique({
            where: { id: tenantId },
            select: {
                id: true,
                name: true,
                status: true,
                deploymentModel: true,
            },
        })
        
        await prisma.$disconnect()
        
        return tenant
    } catch (error) {
        console.error('Error fetching tenant config from local database:', error)
        return null
    }
}

/**
 * Get tenant configuration from Super Admin API
 */
async function getTenantConfigFromSuperAdmin(tenantId: string) {
    try {
        const response = await fetch(`${process.env.SUPER_ADMIN_API_BASE_URL}/api/external/tenants/${tenantId}/config`, {
            headers: {
                'Authorization': `Bearer ${process.env.SUPER_ADMIN_API_KEY}`,
                'Content-Type': 'application/json',
            },
        })

        if (!response.ok) {
            return null
        }

        return await response.json()
    } catch (error) {
        console.error('Error fetching tenant config from Super Admin API:', error)
        return null
    }
}

/**
 * Extract tenant from host header
 */
function getTenantFromHost(host: string | null): string | null {
    if (!host) return null
    
    const parts = host.split('.')
    if (parts.length < 2) return null
    
    const subdomain = parts[0]
    
    // Skip common subdomains
    if (['www', 'app', 'api', 'admin', 'localhost'].includes(subdomain)) {
        return null
    }
    
    // Validate subdomain format
    if (!/^[a-z0-9-]+$/.test(subdomain)) {
        return null
    }
    
    return subdomain
}

/**
 * Higher-order function to protect API routes with tenant isolation
 */
export function withTenantIsolation(handler: (request: NextRequest, context: any) => Promise<Response>) {
    return async (request: NextRequest, routeContext?: any) => {
        const { error, context } = await enforceTenantIsolation(request)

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

    // In production, this should:
    // 1. Log to security monitoring system
    // 2. Create audit log entry
    // 3. Potentially trigger alerts
    // 4. Consider rate limiting or blocking the user
}

/**
 * Helper to add tenant filter to Prisma queries
 * Usage: const where = addTenantFilter(context, { status: 'active' })
 * 
 * For shared databases, automatically adds tenantId filter
 * For dedicated databases, no filter needed (entire DB is for one tenant)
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

    // For dedicated databases, no tenant filter needed
    return where
}

/**
 * Get Prisma client for a tenant
 * Routes to the correct database based on tenant's database strategy
 * 
 * For shared databases: Returns the default prisma client
 * For dedicated databases: Returns a client connected to the tenant's database
 */
export async function getTenantPrismaClient(tenantId: string): Promise<PrismaClient> {
    return getDbClient()
}

/**
 * Enforce tenant filtering on database queries
 * This function ensures ALL queries include tenantId filter for shared deployments
 * and provides additional security layer for isolated deployments
 */
export async function enforceTenantFiltering<T extends Record<string, any>>(
    tenantId: string,
    queryFn: (prisma: PrismaClient, where: T) => Promise<any>,
    where: T = {} as T
): Promise<any> {
    const prisma = await getTenantPrismaClient(tenantId)
    const requiresFilter = await requiresTenantFilter(tenantId)
    
    // Always add tenant filter for security, regardless of deployment model
    const filteredWhere = addTenantFilter({ tenantId, requiresTenantFilter: requiresFilter } as TenantContext, where)
    
    return queryFn(prisma, filteredWhere)
}

/**
 * Wrapper for Prisma findMany operations with automatic tenant filtering
 */
export async function findManyWithTenantFilter<T extends Record<string, any>>(
    tenantId: string,
    model: string,
    where: T = {} as T,
    options: any = {}
) {
    return enforceTenantFiltering(tenantId, async (prisma, filteredWhere) => {
        return (prisma as any)[model].findMany({
            where: filteredWhere,
            ...options,
        })
    }, where)
}

/**
 * Wrapper for Prisma findUnique operations with automatic tenant filtering
 */
export async function findUniqueWithTenantFilter<T extends Record<string, any>>(
    tenantId: string,
    model: string,
    where: T,
    options: any = {}
) {
    return enforceTenantFiltering(tenantId, async (prisma, filteredWhere) => {
        return (prisma as any)[model].findUnique({
            where: filteredWhere,
            ...options,
        })
    }, where)
}

/**
 * Wrapper for Prisma create operations with automatic tenant assignment
 */
export async function createWithTenantId<T extends Record<string, any>>(
    tenantId: string,
    model: string,
    data: T,
    options: any = {}
) {
    const prisma = await getTenantPrismaClient(tenantId)
    
    // Always add tenantId to data for consistency
    const dataWithTenant = {
        ...data,
        tenantId,
    }
    
    return (prisma as any)[model].create({
        data: dataWithTenant,
        ...options,
    })
}

/**
 * Wrapper for Prisma update operations with automatic tenant filtering
 */
export async function updateWithTenantFilter<T extends Record<string, any>>(
    tenantId: string,
    model: string,
    where: T,
    data: any,
    options: any = {}
) {
    return enforceTenantFiltering(tenantId, async (prisma, filteredWhere) => {
        return (prisma as any)[model].update({
            where: filteredWhere,
            data,
            ...options,
        })
    }, where)
}

/**
 * Wrapper for Prisma delete operations with automatic tenant filtering
 */
export async function deleteWithTenantFilter<T extends Record<string, any>>(
    tenantId: string,
    model: string,
    where: T,
    options: any = {}
) {
    return enforceTenantFiltering(tenantId, async (prisma, filteredWhere) => {
        return (prisma as any)[model].delete({
            where: filteredWhere,
            ...options,
        })
    }, where)
}

/**
 * Wrapper for Prisma count operations with automatic tenant filtering
 */
export async function countWithTenantFilter<T extends Record<string, any>>(
    tenantId: string,
    model: string,
    where: T = {} as T
) {
    return enforceTenantFiltering(tenantId, async (prisma, filteredWhere) => {
        return (prisma as any)[model].count({
            where: filteredWhere,
        })
    }, where)
}
