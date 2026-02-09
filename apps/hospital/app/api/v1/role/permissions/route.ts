/**
 * Permissions API Routes
 * Location: apps/hospital/app/api/v1/role/permissions/route.ts
 * Requirements: 7.6
 * 
 * Security Features:
 * - Rate limiting via @healthai/services
 * - Audit logging for DISHA compliance
 */

import { NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { ZodError } from 'zod'
import { RoleService } from '@/services/role/role.service'
import { validateQueryPermissionsParams, isRoleError } from '@/services/role'
import { withRateLimit, HospitalRateLimitPresets } from '@healthai/services'
import {
  AuditLogger,
  AuditResource,
  extractIpAddress,
  extractUserAgent,
} from '@/lib/security'

// ============================================================================
// RESPONSE HELPERS
// ============================================================================

function successResponse<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ success: true, data }, { status })
}

function errorResponse(code: string, message: string, status: number): NextResponse {
  return NextResponse.json(
    {
      success: false,
      error: { code, message, timestamp: new Date().toISOString() },
    },
    { status }
  )
}

// ============================================================================
// AUTH MIDDLEWARE
// ============================================================================

async function verifyAuth(): Promise<
  | { error: NextResponse }
  | { session: { tenantId: string; userId: string; portal: string } }
> {
  const session = await getServerSession()
  if (!session) {
    return { error: errorResponse('UNAUTHORIZED', 'Authentication required', 401) }
  }
  if (session.portal !== 'hospital') {
    return { error: errorResponse('FORBIDDEN', 'Hospital portal access required', 403) }
  }
  return { session }
}

// ============================================================================
// GET /api/v1/role/permissions
// ============================================================================

/**
 * Get all permissions, optionally filtered by category
 * Query params:
 *   - category: 'clinical' | 'administrative' | 'financial'
 *   - resource: filter by resource name
 *   - search: search in displayName, resource, action
 *   - grouped: if 'true', returns permissions grouped by category
 */
async function handleGet(req: Request): Promise<NextResponse> {
  const auth = await verifyAuth()
  if ('error' in auth) return auth.error

  try {
    const { searchParams } = new URL(req.url)
    const grouped = searchParams.get('grouped') === 'true'

    if (grouped) {
      // Return permissions grouped by category (Requirement 7.6)
      const result = await RoleService.getPermissionsByCategory()

      // Audit log for PHI read
      await AuditLogger.logPhiRead({
        tenantId: auth.session.tenantId,
        userId: auth.session.userId,
        resource: AuditResource.ROLE,
        endpoint: '/api/v1/role/permissions',
        method: 'GET',
        ipAddress: extractIpAddress(req),
        userAgent: extractUserAgent(req),
        description: 'Retrieved permissions grouped by category',
      })

      return successResponse(result)
    }

    // Return flat list with optional filters
    const params = {
      category: searchParams.get('category') ?? undefined,
      resource: searchParams.get('resource') ?? undefined,
      search: searchParams.get('search') ?? undefined,
      isActive: searchParams.get('isActive') ?? undefined,
    }

    const validatedParams = validateQueryPermissionsParams(params)
    const permissions = await RoleService.getAllPermissions(validatedParams)

    // Audit log for PHI read
    await AuditLogger.logPhiRead({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.ROLE,
      endpoint: '/api/v1/role/permissions',
      method: 'GET',
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: `Retrieved permissions list`,
    })

    return successResponse({ permissions })
  } catch (error) {
    return handleError(error)
  }
}

export const GET = withRateLimit(handleGet as (...args: unknown[]) => Promise<Response>, HospitalRateLimitPresets.settings)

// ============================================================================
// ERROR HANDLER
// ============================================================================

function handleError(error: unknown): NextResponse {
  console.error('[Permissions API] Error:', error instanceof Error ? error.message : 'Unknown error')

  if (error instanceof ZodError) {
    return errorResponse('VALIDATION_ERROR', error.errors[0].message, 400)
  }

  if (isRoleError(error)) {
    return NextResponse.json(error.toResponse(), { status: error.statusCode })
  }

  return errorResponse('INTERNAL_ERROR', 'An error occurred', 500)
}
