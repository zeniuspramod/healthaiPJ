/**
 * StaffMember API Routes (by ID)
 * Location: apps/hospital/app/api/v1/staff-member/[id]/route.ts
 * 
 * Security Features:
 * - Rate limiting via @healthai/services
 * - Audit logging for DISHA compliance
 * - Input sanitization for OWASP compliance
 */

import { NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { ZodError } from 'zod'
import { StaffMemberService } from '@/services/staff-member/staff-member.service'
import { validateUpdateStaffMemberRequest } from '@/services/staff-member'
import { isStaffMemberError } from '@/services/staff-member'
import { withRateLimit, HospitalRateLimitPresets } from '@healthai/services'
import {
  AuditLogger,
  AuditResource,
  extractIpAddress,
  extractUserAgent,
  sanitizeRequestBody,
} from '@/lib/security'

type RouteContext = { params: Promise<{ id: string }> }

function successResponse<T>(data: T, status: number = 200) {
  return NextResponse.json({ success: true, data }, { status })
}

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json({ success: false, error: { code, message, timestamp: new Date().toISOString() } }, { status })
}

async function verifyAuth() {
  const session = await getServerSession()
  if (!session) return { error: errorResponse('UNAUTHORIZED', 'Authentication required', 401) }
  if (session.portal !== 'hospital') return { error: errorResponse('FORBIDDEN', 'Hospital portal access required', 403) }
  return { session }
}

async function handleGet(req: Request, context: RouteContext) {
  const auth = await verifyAuth()
  if (auth.error) return auth.error

  try {
    const { id } = await context.params
    const result = await StaffMemberService.getById(auth.session.tenantId, id, auth.session.userId)

    await AuditLogger.logPhiRead({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.STAFF_MEMBER,
      resourceId: id,
      endpoint: `/api/v1/staff-member/${id}`,
      method: 'GET',
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: `Retrieved staff member: ${id}`,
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

async function handlePut(req: Request, context: RouteContext) {
  const auth = await verifyAuth()
  if (auth.error) return auth.error

  try {
    const { id } = await context.params
    const rawBody = await req.json()
    const sanitizedBody = await sanitizeRequestBody(rawBody, {
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      ipAddress: extractIpAddress(req),
      endpoint: `/api/v1/staff-member/${id}`,
    })
    const data = validateUpdateStaffMemberRequest(sanitizedBody)
    const result = await StaffMemberService.update(auth.session.tenantId, id, data, auth.session.userId)

    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.STAFF_MEMBER,
      resourceId: id,
      operation: 'update',
      endpoint: `/api/v1/staff-member/${id}`,
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      newValues: data,
      description: `Updated staff member: ${id}`,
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

async function handleDelete(req: Request, context: RouteContext) {
  const auth = await verifyAuth()
  if (auth.error) return auth.error

  try {
    const { id } = await context.params
    await StaffMemberService.delete(auth.session.tenantId, id, auth.session.userId)

    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.STAFF_MEMBER,
      resourceId: id,
      operation: 'delete',
      endpoint: `/api/v1/staff-member/${id}`,
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: `Deleted staff member: ${id}`,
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

function handleError(error: unknown) {
  console.error('[Staff Member API] Error:', error instanceof Error ? error.message : 'Unknown error')
  if (error instanceof ZodError) return errorResponse('VALIDATION_ERROR', error.errors[0].message, 400)
  if (isStaffMemberError(error)) return NextResponse.json(error.toResponse(), { status: error.statusCode })
  if (error instanceof Error && error.message.includes('not found')) return errorResponse('NOT_FOUND', 'Resource not found', 404)
  return errorResponse('INTERNAL_ERROR', 'An error occurred', 500)
}
