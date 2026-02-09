/**
 * Role API Routes (by ID)
 * Location: apps/hospital/app/api/v1/role/[id]/route.ts
 * Requirements: 7.1, 7.7, 7.8, 7.9, 12.1
 * 
 * Security Features:
 * - Rate limiting via @healthai/services
 * - Audit logging for DISHA compliance
 * - Input sanitization for OWASP compliance
 */

import { NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { ZodError } from 'zod'
import { RoleService } from '@/services/role/role.service'
import { validateUpdateRoleRequest, isRoleError } from '@/services/role'
import { withRateLimit, HospitalRateLimitPresets } from '@healthai/services'
import {
  AuditLogger,
  AuditResource,
  extractIpAddress,
  extractUserAgent,
  sanitizeRequestBody,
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
// GET /api/v1/role/[id] - Get role details with permissions
// ============================================================================

async function handleGet(req: Request, context: RouteContext): Promise<NextResponse> {
  const auth = await verifyAuth()
  if ('error' in auth) return auth.error

  try {
    const { id } = await context.params
    const result = await RoleService.getById(auth.session.tenantId, id)

    // Audit log for PHI read
    await AuditLogger.logPhiRead({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.ROLE,
      resourceId: id,
      endpoint: `/api/v1/role/${id}`,
      method: 'GET',
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: `Retrieved role: ${result.name}`,
    })

    return successResponse(result)
  } catch (error) {
    return handleError(error)
  }
}

export const GET = withRateLimit(
  ((req: Request, ctx: RouteContext) => handleGet(req, ctx)) as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.settings
)

// ============================================================================
// PUT /api/v1/role/[id] - Update role details
// ============================================================================

async function handlePut(req: Request, context: RouteContext): Promise<NextResponse> {
  const auth = await verifyAuth()
  if ('error' in auth) return auth.error

  try {
    const { id } = await context.params
    
    // Sanitize and validate request body
    const rawBody = await req.json()
    const sanitizedBody = await sanitizeRequestBody(rawBody, {
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      ipAddress: extractIpAddress(req),
      endpoint: `/api/v1/role/${id}`,
    })
    const data = validateUpdateRoleRequest(sanitizedBody)
    
    const result = await RoleService.update(
      auth.session.tenantId,
      auth.session.userId,
      id,
      data
    )

    // Audit log for PHI write
    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.ROLE,
      resourceId: id,
      operation: 'update',
      endpoint: `/api/v1/role/${id}`,
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      newValues: data,
      description: `Updated role: ${result.name}`,
    })

    return successResponse(result)
  } catch (error) {
    return handleError(error)
  }
}

export const PUT = withRateLimit(
  ((req: Request, ctx: RouteContext) => handlePut(req, ctx)) as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.settings
)

// ============================================================================
// DELETE /api/v1/role/[id] - Delete a role (soft delete)
// ============================================================================

async function handleDelete(req: Request, context: RouteContext): Promise<NextResponse> {
  const auth = await verifyAuth()
  if ('error' in auth) return auth.error

  try {
    const { id } = await context.params
    await RoleService.delete(auth.session.tenantId, auth.session.userId, id)

    // Audit log for PHI write
    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.ROLE,
      resourceId: id,
      operation: 'delete',
      endpoint: `/api/v1/role/${id}`,
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: `Deleted role: ${id}`,
    })

    return successResponse({ deleted: true })
  } catch (error) {
    return handleError(error)
  }
}

export const DELETE = withRateLimit(
  ((req: Request, ctx: RouteContext) => handleDelete(req, ctx)) as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.settings
)

// ============================================================================
// ERROR HANDLER
// ============================================================================

function handleError(error: unknown): NextResponse {
  console.error('[Role API] Error:', error instanceof Error ? error.message : 'Unknown error')

  if (error instanceof ZodError) {
    return errorResponse('VALIDATION_ERROR', error.errors[0].message, 400)
  }

  if (isRoleError(error)) {
    return NextResponse.json(error.toResponse(), { status: error.statusCode })
  }

  return errorResponse('INTERNAL_ERROR', 'An error occurred', 500)
}
