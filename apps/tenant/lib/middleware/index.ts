/**
 * Platform-Compatible Middleware Exports
 * Provides backward compatibility while using platform services
 */

// Tenant isolation middleware
export {
    getPlatformTenantContext as getTenantContext,
    validateTenantAccess,
    enforcePlatformTenantIsolation as enforceTenantIsolation,
    withPlatformTenantIsolation as withTenantIsolation,
    logSecurityViolation,
    addTenantFilter,
    getPlatformTenantDatabase as getTenantPrismaClient,
    getTenantContextFromHeaders,
    type TenantContext
} from './tenant-isolation'

// License validation middleware
export {
    requireLicense,
    withLicense,
    checkFeatureAccess,
    enforceQuantityLimits,
    getTenantLicenses,
    checkMultipleLicenses,
    getLicenseContextFromHeaders
} from './license-validation'
