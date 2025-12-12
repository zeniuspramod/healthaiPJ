import { NextRequest, NextResponse } from 'next/server'
import { enforceTenantIsolation, TenantContext } from './tenant-isolation'

/**
 * API Route Protection Utilities
 * 
 * These utilities provide easy-to-use wrappers for protecting API routes
 * with tenant isolation and automatic tenant filtering.
 */

export interface ProtectedApiContext {
  tenantContext: TenantContext
  request: NextRequest
}

export type ProtectedApiHandler = (
  request: NextRequest,
  context: ProtectedApiContext
) => Promise<Response>

/**
 * Protect an API route with tenant isolation
 * 
 * Usage:
 * export const GET = protectApiRoute(async (request, { tenantContext }) => {
 *   // Your API logic here
 *   // tenantContext.tenantId is guaranteed to be valid
 * })
 */
export function protectApiRoute(handler: ProtectedApiHandler) {
  return async (request: NextRequest, routeContext?: any) => {
    // Enforce tenant isolation
    const { error, context } = await enforceTenantIsolation(request)

    if (error) {
      return error
    }

    if (!context) {
      return NextResponse.json(
        { 
          error: { 
            code: 'FORBIDDEN', 
            message: 'No tenant context available' 
          } 
        },
        { status: 403 }
      )
    }

    // Call the protected handler with tenant context
    try {
      return await handler(request, {
        tenantContext: context,
        request,
      })
    } catch (error) {
      console.error('Protected API route error:', error)
      return NextResponse.json(
        { 
          error: { 
            code: 'INTERNAL_ERROR', 
            message: 'Internal server error' 
          } 
        },
        { status: 500 }
      )
    }
  }
}

/**
 * Extract tenant ID from request headers (set by middleware)
 * Fallback to session if headers not available
 */
export function getTenantIdFromRequest(request: NextRequest): string | null {
  // Try to get from headers first (set by middleware)
  const tenantId = request.headers.get('x-tenant-id')
  if (tenantId) {
    return tenantId
  }

  // Fallback - this shouldn't happen if middleware is working correctly
  console.warn('Tenant ID not found in request headers, this indicates middleware may not be running')
  return null
}

/**
 * Extract user ID from request headers (set by middleware)
 */
export function getUserIdFromRequest(request: NextRequest): string | null {
  return request.headers.get('x-user-id')
}

/**
 * Extract user role from request headers (set by middleware)
 */
export function getUserRoleFromRequest(request: NextRequest): string | null {
  return request.headers.get('x-user-role')
}

/**
 * Extract subdomain from request headers (set by middleware)
 */
export function getSubdomainFromRequest(request: NextRequest): string | null {
  return request.headers.get('x-subdomain')
}

/**
 * Validate that a resource belongs to the authenticated tenant
 * This should be used when accessing resources by ID to prevent cross-tenant access
 */
export async function validateResourceAccess(
  tenantId: string,
  resourceTenantId: string,
  resourceType: string,
  resourceId: string
): Promise<boolean> {
  if (tenantId !== resourceTenantId) {
    // Log security violation
    console.error('SECURITY VIOLATION: Cross-tenant resource access attempt', {
      authenticatedTenantId: tenantId,
      resourceTenantId,
      resourceType,
      resourceId,
      timestamp: new Date().toISOString(),
    })
    
    return false
  }
  
  return true
}

/**
 * Higher-order function for role-based access control within tenant
 */
export function requireRole(allowedRoles: string[]) {
  return function (handler: ProtectedApiHandler): ProtectedApiHandler {
    return async (request: NextRequest, context: ProtectedApiContext) => {
      const userRole = context.tenantContext.role
      
      if (!allowedRoles.includes(userRole)) {
        return NextResponse.json(
          { 
            error: { 
              code: 'FORBIDDEN', 
              message: `Access denied. Required roles: ${allowedRoles.join(', ')}` 
            } 
          },
          { status: 403 }
        )
      }
      
      return handler(request, context)
    }
  }
}

/**
 * Combine multiple middleware functions
 */
export function combineMiddleware(...middlewares: Array<(handler: ProtectedApiHandler) => ProtectedApiHandler>) {
  return function (handler: ProtectedApiHandler): ProtectedApiHandler {
    return middlewares.reduceRight((acc, middleware) => middleware(acc), handler)
  }
}

/**
 * Example usage patterns:
 * 
 * // Basic protection
 * export const GET = protectApiRoute(async (request, { tenantContext }) => {
 *   // Your logic here
 * })
 * 
 * // With role requirement
 * export const POST = protectApiRoute(
 *   requireRole(['admin', 'doctor'])(async (request, { tenantContext }) => {
 *     // Only admins and doctors can access
 *   })
 * )
 * 
 * // Multiple middleware
 * export const DELETE = protectApiRoute(
 *   combineMiddleware(
 *     requireRole(['admin']),
 *     // Add more middleware here
 *   )(async (request, { tenantContext }) => {
 *     // Your logic here
 *   })
 * )
 */