/**
 * Role Users API Routes
 * Location: apps/hospital/app/api/v1/role/[id]/users/route.ts
 * Requirements: 7.7
 * 
 * Security Features:
 * - Rate limiting via @healthai/services
 * - Audit logging for DISHA compliance
 */

import { NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { RoleService } from '@/services/role/role.service'
import { isRoleError } from '@/services/role'
import { withRateLimit, HospitalRateLimitPresets } from '@healthai/services'
import {
  AuditLogger,
  AuditResource,
  extractIpAddress,
  extractUserAgent,
} from '@/lib/security'

// ============================================================================
// TYPES
// ============================================================================

type RouteContext = { params: Promise<{ id: string }> }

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
// GET /api/v1/role/[id]/users
// ============================================================================

/**
 * Get users assigned to a specific role (Requirement 7.7)
 */
async function handleGet(req: Request, context: RouteContext): Promise<NextResponse> {
  const auth = await verifyAuth()
  if ('error' in auth) return auth.error

  try {
    const { id } = await context.params
    const users = await RoleService.getUsersWithRole(auth.session.tenantId, id)

    // Audit log for PHI read
    await AuditLogger.logPhiRead({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.ROLE,
      resourceId: id,
      endpoint: `/api/v1/role/${id}/users`,
      method: 'GET',
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: `Retrieved users for role: ${id}`,
    })

    return successResponse({ users })
  } catch (error) {
    return handleError(error)
  }
}

export const GET = withRateLimit(
  ((req: Request, ctx: RouteContext) => handleGet(req, ctx)) as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.settings
)

// ============================================================================
// ERROR HANDLER
// ============================================================================

function handleError(error: unknown): NextResponse {
  console.error('[Role Users API] Error:', error instanceof Error ? error.message : 'Unknown error')

  if (isRoleError(error)) {
    return NextResponse.json(error.toResponse(), { status: error.statusCode })
  }

  return errorResponse('INTERNAL_ERROR', 'An error occurred', 500)
}
