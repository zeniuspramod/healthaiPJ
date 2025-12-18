import { NextResponse, NextRequest } from 'next/server'
import { getTenantContext } from './tenant-isolation'
import { LicenseService } from '../services/license-service'
import prisma from '@/lib/db'

/**
 * Middleware to require a specific license for route access
 */
export function requireLicense(moduleKey: string) {
    return async (request: Request, context?: any) => {
        const tenantContext = await getTenantContext()

        if (!tenantContext) {
            return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }, { status: 401 })
        }

        // Check if tenant has the required license
        const hasLicense = await LicenseService.validateLicenseAccess(tenantContext.tenantId, moduleKey)

        if (!hasLicense) {
            return NextResponse.json(
                {
                    error: {
                        code: 'LICENSE_REQUIRED',
                        message: `This feature requires the ${moduleKey} license. Please contact your administrator to upgrade your plan.`,
                        module: moduleKey,
                    },
                },
                { status: 403 }
            )
        }

        // License is valid, continue with request
        return null // Indicates success, caller should proceed
    }
}

/**
 * Higher-order function to protect routes with license requirement
 */
export function withLicense(moduleKey: string, handler: (request: NextRequest, context?: any) => Promise<Response>) {
    return async (request: NextRequest, routeContext?: any) => {
        const licenseCheck = await requireLicense(moduleKey)(request, routeContext)

        if (licenseCheck) {
            // License check failed, return error response
            return licenseCheck
        }

        // License is valid, proceed with handler
        return handler(request, routeContext)
    }
}

/**
 * Check if tenant has access to a specific feature
 */
export async function checkFeatureAccess(tenantId: string, featureKey: string): Promise<boolean> {
    return LicenseService.validateLicenseAccess(tenantId, featureKey)
}

/**
 * Enforce quantity limits for capacity-based licenses (e.g., user seats)
 */
export async function enforceQuantityLimits(tenantId: string, resourceType: 'users' | 'storage' | 'api_calls'): Promise<{
    allowed: boolean
    current: number
    limit: number
    message?: string
}> {
    const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        include: {
            _count: {
                select: {
                    users: { where: { isActive: true } },
                },
            },
            metrics: true,
        },
    })

    if (!tenant) {
        return {
            allowed: false,
            current: 0,
            limit: 0,
            message: 'Tenant not found',
        }
    }

    switch (resourceType) {
        case 'users':
            const currentUsers = tenant._count.users
            const userLimit = tenant.maxUsers
            return {
                allowed: currentUsers < userLimit,
                current: currentUsers,
                limit: userLimit,
                message: currentUsers >= userLimit ? 'User seat limit reached. Please upgrade your plan.' : undefined,
            }

        case 'storage':
            const currentStorage = tenant.metrics?.storageUsedMB || 0
            const storageLimit = tenant.storageQuotaMB
            return {
                allowed: currentStorage < storageLimit,
                current: currentStorage,
                limit: storageLimit,
                message: currentStorage >= storageLimit ? 'Storage quota exceeded. Please upgrade your plan.' : undefined,
            }

        case 'api_calls':
            const currentApiCalls = tenant.metrics?.apiCallsToday || 0
            const apiLimit = tenant.apiRateLimit
            return {
                allowed: currentApiCalls < apiLimit,
                current: currentApiCalls,
                limit: apiLimit,
                message: currentApiCalls >= apiLimit ? 'API rate limit exceeded. Please try again later or upgrade your plan.' : undefined,
            }

        default:
            return {
                allowed: false,
                current: 0,
                limit: 0,
                message: 'Unknown resource type',
            }
    }
}

/**
 * Get all active licenses for a tenant
 */
export async function getTenantLicenses(tenantId: string) {
    return LicenseService.getTenantLicenses(tenantId)
}

/**
 * Check multiple license requirements at once
 */
export async function checkMultipleLicenses(tenantId: string, moduleKeys: string[]): Promise<Record<string, boolean>> {
    const results: Record<string, boolean> = {}

    for (const key of moduleKeys) {
        results[key] = await LicenseService.validateLicenseAccess(tenantId, key)
    }

    return results
}
