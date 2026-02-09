/**
 * Department API Routes by ID
 * Location: apps/hospital/app/api/v1/department/[id]/route.ts
 * 
 * GET    - Get department by ID
 * PUT    - Update department
 * DELETE - Soft delete department
 * 
 * Security Features:
 * - Rate limiting via @healthai/services
 * - Audit logging for DISHA compliance
 * - Input sanitization for OWASP compliance
 */

import { NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { DepartmentService } from '@/services/department/department.service'
import { validateUpdateDepartmentRequest, isDepartmentError } from '@/services/department'
import { ZodError } from 'zod'
import { withRateLimit, HospitalRateLimitPresets } from '@healthai/services'
import {
  AuditLogger,
  AuditResource,
  extractIpAddress,
  extractUserAgent,
  sanitizeRequestBody,
} from '@/lib/security'

interface RouteParams {
  params: Promise<{ id: string }>
}

// =============================================================================
// GET - Get Department by ID (with rate limiting)
// =============================================================================

async function handleGet(request: Request, { params }: RouteParams) {
  try {
    const session = await getServerSession()
    if (!session?.tenantId) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } },
        { status: 401 }
      )
    }

    const { id } = await params
    const result = await DepartmentService.getById(session.tenantId, id)

    // Audit log for PHI read
    await AuditLogger.logPhiRead({
      tenantId: session.tenantId,
      userId: session.userId,
      resource: AuditResource.DEPARTMENT,
      resourceId: id,
      endpoint: `/api/v1/department/${id}`,
      method: 'GET',
      ipAddress: extractIpAddress(request),
      userAgent: extractUserAgent(request),
      description: `Retrieved department: ${result.name}`,
    })

    return NextResponse.json({ success: true, data: result })
  } catch (error) {
    return handleError(error)
  }
}

export const GET = withRateLimit(
  ((req: Request, ctx: RouteParams) => handleGet(req, ctx)) as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.settings
)

// =============================================================================
// PUT - Update Department (with rate limiting)
// =============================================================================

async function handlePut(request: Request, { params }: RouteParams) {
  try {
    const session = await getServerSession()
    if (!session?.tenantId || !session?.userId) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } },
        { status: 401 }
      )
    }

    const { id } = await params
    
    // Sanitize and validate request body
    const rawBody = await request.json()
    const sanitizedBody = await sanitizeRequestBody(rawBody, {
      tenantId: session.tenantId,
      userId: session.userId,
      ipAddress: extractIpAddress(request),
      endpoint: `/api/v1/department/${id}`,
    })
    const data = validateUpdateDepartmentRequest(sanitizedBody)

    const result = await DepartmentService.update(
      session.tenantId,
      session.userId,
      id,
      data
    )

    // Audit log for PHI write (update)
    await AuditLogger.logPhiWrite({
      tenantId: session.tenantId,
      userId: session.userId,
      resource: AuditResource.DEPARTMENT,
      resourceId: id,
      operation: 'update',
      endpoint: `/api/v1/department/${id}`,
      ipAddress: extractIpAddress(request),
      userAgent: extractUserAgent(request),
      newValues: data,
      description: `Updated department: ${result.name}`,
    })

    return NextResponse.json({ success: true, data: result })
  } catch (error) {
    return handleError(error)
  }
}

export const PUT = withRateLimit(
  ((req: Request, ctx: RouteParams) => handlePut(req, ctx)) as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.settings
)

// =============================================================================
// DELETE - Soft Delete Department (with rate limiting)
// =============================================================================

async function handleDelete(request: Request, { params }: RouteParams) {
  try {
    const session = await getServerSession()
    if (!session?.tenantId || !session?.userId) {
      return NextResponse.json(
        { success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } },
        { status: 401 }
      )
    }

    const { id } = await params
    await DepartmentService.delete(
      session.tenantId,
      session.userId,
      id
    )

    // Audit log for PHI write (delete)
    await AuditLogger.logPhiWrite({
      tenantId: session.tenantId,
      userId: session.userId,
      resource: AuditResource.DEPARTMENT,
      resourceId: id,
      operation: 'delete',
      endpoint: `/api/v1/department/${id}`,
      ipAddress: extractIpAddress(request),
      userAgent: extractUserAgent(request),
      description: `Deleted department: ${id}`,
    })

    return NextResponse.json({ success: true, message: 'Department deleted' })
  } catch (error) {
    return handleError(error)
  }
}

export const DELETE = withRateLimit(
  ((req: Request, ctx: RouteParams) => handleDelete(req, ctx)) as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.settings
)

// =============================================================================
// ERROR HANDLER
// =============================================================================

function handleError(error: unknown): NextResponse {
  if (isDepartmentError(error)) {
    return NextResponse.json(error.toResponse(), { status: error.statusCode })
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input',
          details: error.errors,
        },
      },
      { status: 400 }
    )
  }

  console.error('Department API Error:', error)
  return NextResponse.json(
    {
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected error occurred',
      },
    },
    { status: 500 }
  )
}
