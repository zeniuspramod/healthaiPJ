/**
 * Hospital Portal - Service Context
 *
 * PURPOSE: Provide tenant context for all hospital services
 * Ensures tenant isolation across all database operations
 *
 * Requirements: Architecture, 12.4 (Tenant Isolation)
 */

import { getHospitalTenantContext } from '@healthai/database'

// ============================================================================
// TYPES
// ============================================================================

/**
 * Service context containing tenant-scoped database client
 */
export interface ServiceContext {
  tenantId: string
  userId?: string
  ipAddress?: string
  userAgent?: string
}

/**
 * Request context extracted from HTTP request
 */
export interface RequestContext {
  tenantId: string
  userId: string
  role?: string
  ipAddress: string
  userAgent: string
  endpoint: string
  method: string
}

// ============================================================================
// CONTEXT HELPERS
// ============================================================================

/**
 * Get hospital database context for a tenant
 * Wraps the database package function for consistent usage
 *
 * @param tenantId - The tenant identifier
 * @returns Database client scoped to the tenant
 */
export async function getServiceContext(tenantId: string) {
  return getHospitalTenantContext(tenantId)
}

/**
 * Extract request context from HTTP request and session
 *
 * @param req - The HTTP request
 * @param session - The user session
 * @returns Request context for audit logging and service operations
 */
export function extractRequestContext(
  req: Request,
  session: { userId: string; tenantId: string; role?: string }
): RequestContext {
  const url = new URL(req.url)

  return {
    tenantId: session.tenantId,
    userId: session.userId,
    role: session.role,
    ipAddress: extractIpAddress(req),
    userAgent: extractUserAgent(req),
    endpoint: url.pathname,
    method: req.method,
  }
}

/**
 * Extract IP address from request headers
 */
export function extractIpAddress(req: Request): string {
  return (
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('x-real-ip') ||
    'unknown'
  )
}

/**
 * Extract user agent from request headers
 */
export function extractUserAgent(req: Request): string {
  return req.headers.get('user-agent') || 'unknown'
}

// ============================================================================
// TENANT ISOLATION HELPERS
// ============================================================================

/**
 * Ensure tenant ID is present in query filters
 * Use this to enforce tenant isolation in all queries
 *
 * @param tenantId - The tenant identifier
 * @param filters - Query filters
 * @returns Filters with tenantId included
 */
export function withTenantFilter<T extends Record<string, unknown>>(
  tenantId: string,
  filters: T
): T & { tenantId: string } {
  return {
    ...filters,
    tenantId,
  }
}

/**
 * Validate that a resource belongs to the tenant
 * Throws error if resource doesn't belong to tenant
 *
 * @param resource - The resource to validate
 * @param tenantId - The expected tenant ID
 * @param resourceName - Name of the resource for error message
 */
export function validateTenantOwnership(
  resource: { tenantId: string } | null,
  tenantId: string,
  resourceName: string
): void {
  if (!resource) {
    throw new Error(`${resourceName} not found`)
  }

  if (resource.tenantId !== tenantId) {
    throw new Error(`${resourceName} does not belong to this tenant`)
  }
}
