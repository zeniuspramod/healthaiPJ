/**
 * Platform-Compatible License Validation Middleware
 * Uses the healthai-platform's unified license validation system
 */

import { NextResponse } from 'next/server'
import { getPlatformTenantContext } from './tenant-isolation'
import { LicenseValidationService, managementDb } from '@healthai/services'
import { getTenantContext as platformGetTenantContext } from '@healthai/database'

/**
 * Platform-compatible middleware to require a specific license for route access
 */
export function requireLicense(moduleKey: string) {
    return async (request: Request, context?: any) => {
        const tenantContext = await getPlatformTenantContext()

        if (!tenantContext) {
            return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Authentication required' } }, { status: 401 })
        }

        // Use platform license validation service
        // Development bypass for inpatient module
        if (process.env.NODE_ENV === 'development' && moduleKey === 'inpatient') {
            console.log(`[LICENSE] Development bypass enabled for ${moduleKey} module`);
            return null; // Allow access
        }
        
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
 * Higher-order function to protect routes with license requirement using platform services
 */
export function withLicense(moduleKey: string, handler: (request: Request, context?: any) => Promise<Response>) {
    return async (request: Request, routeContext?: any) => {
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
 * Check if tenant has access to a specific feature using platform services
 */
export async function checkFeatureAccess(tenantId: string, featureKey: string): Promise<boolean> {
    return LicenseValidationService.hasFeature(tenantId, featureKey)
}

/**
 * Enforce quantity limits for capacity-based licenses using platform management database
 */
export async function enforceQuantityLimits(tenantId: string, resourceType: 'users' | 'storage' | 'api_calls'): Promise<{
    allowed: boolean
    current: number
    limit: number
    message?: string
}> {
    // Get tenant info from platform management database
    const tenant = await managementDb.tenant.findUnique({
        where: { id: tenantId },
        include: {
            subscription: {
                include: {
                    subscriptionLicenses: {
                        where: {
                            isActive: true,
                            OR: [
                                { expiresAt: null },
                                { expiresAt: { gt: new Date() } }
                            ]
                        },
                        include: {
                            licenseType: true
                        }
                    }
                }
            }
        }
    })

    if (!tenant || !tenant.subscription) {
        return {
            allowed: false,
            current: 0,
            limit: 0,
            message: 'Tenant or subscription not found',
        }
    }

    // Get limits from active licenses
    const activeLicenses = tenant.subscription.subscriptionLicenses
    let userLimit = 5 // Default limit
    let storageLimit = 1000 // Default 1GB in MB
    let apiLimit = 10000 // Default 10k calls per day

    // Find the highest limits from active licenses
    for (const license of activeLicenses) {
        const licenseType = license.licenseType
        if (licenseType.maxUsers && licenseType.maxUsers > userLimit) {
            userLimit = licenseType.maxUsers
        }
        if (licenseType.storageQuotaMB && licenseType.storageQuotaMB > storageLimit) {
            storageLimit = licenseType.storageQuotaMB
        }
        if (licenseType.apiRateLimit && licenseType.apiRateLimit > apiLimit) {
            apiLimit = licenseType.apiRateLimit
        }
    }

    switch (resourceType) {
        case 'users':
            // Count active users in the tenant
            const { db } = await platformGetTenantContext(tenantId)
            const currentUsers = await db.user.count({
                where: { 
                    tenantId,
                    isActive: true 
                }
            })

            return {
                allowed: currentUsers < userLimit,
                current: currentUsers,
                limit: userLimit,
                message: currentUsers >= userLimit ? 'User seat limit reached. Please upgrade your plan.' : undefined,
            }

        case 'storage':
            // TODO: Implement storage tracking when tenant metrics are available
            const currentStorage = 0 // Would come from tenant metrics
            return {
                allowed: currentStorage < storageLimit,
                current: currentStorage,
                limit: storageLimit,
                message: currentStorage >= storageLimit ? 'Storage quota exceeded. Please upgrade your plan.' : undefined,
            }

        case 'api_calls':
            // TODO: Implement API call tracking when tenant metrics are available
            const currentApiCalls = 0 // Would come from tenant metrics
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
 * Get all active licenses for a tenant using platform services
 */
export async function getTenantLicenses(tenantId: string) {
    const licenseService = new LicenseValidationService()
    return licenseService.getTenantLicenses(tenantId)
}

/**
 * Check multiple license requirements at once using platform services
 */
export async function checkMultipleLicenses(tenantId: string, moduleKeys: string[]): Promise<Record<string, boolean>> {
    const results: Record<string, boolean> = {}

    for (const key of moduleKeys) {
        results[key] = await LicenseValidationService.hasFeature(tenantId, key)
    }

    return results
}

/**
 * Extract license context from request headers (set by middleware)
 */
export function getLicenseContextFromHeaders(request: Request): string[] {
    const licensesHeader = request.headers.get('x-tenant-licenses')
    if (!licensesHeader) {
        return []
    }
    
    try {
        return JSON.parse(licensesHeader)
    } catch {
        return []
    }
}