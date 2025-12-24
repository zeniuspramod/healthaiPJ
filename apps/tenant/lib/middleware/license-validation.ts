import { NextResponse, NextRequest } from 'next/server'
import { getTenantContext } from './tenant-isolation'
import { LicenseValidationService, getManagementClient } from '@healthai/services'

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
        const hasLicense = await LicenseValidationService.hasFeature(tenantContext.tenantId, moduleKey)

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
    return LicenseValidationService.hasFeature(tenantId, featureKey)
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
    const managementClient = getManagementClient()
    const { getApplicationClient } = await import('@healthai/services') // avoid circular if needed or just import top level

    // Get limits from Management DB
    const tenant = await managementClient.tenant.findUnique({
        where: { id: tenantId },
        include: {
            // metrics: true, // Assuming metrics are in Management DB? If not, remove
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

    let current = 0
    let limit = 0
    let message = undefined

    switch (resourceType) {
        case 'users':
            // Get user count from Application DB
            const appClient = getApplicationClient()
            // Note: ApplicationClient returns shared client, we need to filter by tenantId
            const userCount = await appClient.user.count({
                where: {
                    tenantId,
                    isActive: true
                }
            })

            current = userCount
            limit = tenant.maxUsers

            if (current >= limit) {
                message = 'User seat limit reached. Please upgrade your plan.'
            }
            break

        case 'storage':
            // Storage metrics usually come from an external service or stored in TenantMetrics
            // Assuming TenantMetrics is in Management DB linked to Tenant?
            // If `metrics` relation exists on Tenant in Management Schema:
            // const metrics = await managementClient.tenantMetrics.findUnique({ where: { tenantId } })
            // For now, defaulting to 0 as placeholder if not implemented
            current = 0 // tenant.metrics?.storageUsedMB || 0
            limit = tenant.storageQuotaMB

            if (current >= limit) {
                message = 'Storage quota exceeded. Please upgrade your plan.'
            }
            break

        case 'api_calls':
            current = 0 // tenant.metrics?.apiCallsToday || 0
            limit = tenant.apiRateLimit

            if (current >= limit) {
                message = 'API rate limit exceeded. Please try again later or upgrade your plan.'
            }
            break

        default:
            return {
                allowed: false,
                current: 0,
                limit: 0,
                message: 'Unknown resource type',
            }
    }

    return {
        allowed: current < limit,
        current,
        limit,
        message
    }
}

/**
 * Get all active licenses for a tenant
 */
export async function getTenantLicenses(tenantId: string) {
    return LicenseValidationService.getActiveLicenses(tenantId)
}

/**
 * Check multiple license requirements at once
 */
export async function checkMultipleLicenses(tenantId: string, moduleKeys: string[]): Promise<Record<string, boolean>> {
    const results: Record<string, boolean> = {}

    for (const key of moduleKeys) {
        results[key] = await LicenseValidationService.hasFeature(tenantId, key)
    }

    return results
}
