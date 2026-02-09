/**
 * API Route Generator
 * Generates route.ts following template patterns
 * MAX LINES: 150
 * Thin handler - delegates to service layer
 * 
 * PRODUCTION FEATURES:
 * - Rate limiting via @healthai/services
 * - Audit logging via @/lib/security
 * - Input sanitization via @/lib/security
 * - Proper auth via @/lib/auth
 */

import { GeneratorConfig, FILE_LIMITS } from './types';
import { writeFile } from './utils';

export function generateApiRoute(config: GeneratorConfig, outputPath: string): boolean {
  const { pascalName, name } = config;

  const content = `/**
 * ${pascalName} API Routes
 * Location: apps/hospital/app/api/v1/${name}/route.ts
 * 
 * SECURITY: Rate limiting, audit logging, input sanitization enabled
 * COMPLIANCE: DISHA (audit), DPDP (consent), OWASP (sanitization)
 */

import { NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { ZodError } from 'zod'
import { withRateLimit, HospitalRateLimitPresets } from '@healthai/services'
import { 
  AuditLogger, 
  AuditResource,
  extractIpAddress,
  extractUserAgent,
  sanitizeRequestBody 
} from '@/lib/security'
import { ${pascalName}Service } from '@/services/${name}/${name}.service'
import { 
  validateQuery${pascalName}Params, 
  validateCreate${pascalName}Request,
} from '@/services/${name}'
import { is${pascalName}Error } from '@/services/${name}'

// ============================================================================
// RESPONSE HELPERS
// ============================================================================

function successResponse<T>(data: T, status: number = 200) {
  return NextResponse.json({ success: true, data }, { status })
}

function errorResponse(code: string, message: string, status: number, details?: Record<string, unknown>) {
  return NextResponse.json({
    success: false,
    error: { code, message, details, timestamp: new Date().toISOString() },
  }, { status })
}

// ============================================================================
// AUTH MIDDLEWARE
// ============================================================================

async function verifyAuth() {
  const session = await getServerSession()
  if (!session) return { error: errorResponse('UNAUTHORIZED', 'Authentication required', 401) }
  if (session.portal !== 'hospital') return { error: errorResponse('FORBIDDEN', 'Hospital portal access required', 403) }
  return { session }
}

// ============================================================================
// ROUTE HANDLERS
// ============================================================================

// GET /api/v1/${name}
async function handleGet(req: Request) {
  const auth = await verifyAuth()
  if (auth.error) return auth.error

  try {
    const { searchParams } = new URL(req.url)
    const params = {
      page: searchParams.get('page') || undefined,
      pageSize: searchParams.get('pageSize') || undefined,
      search: searchParams.get('search') || undefined,
      isActive: searchParams.get('isActive') || undefined,
      sortBy: searchParams.get('sortBy') || undefined,
      sortOrder: searchParams.get('sortOrder') || undefined,
    }
    const validatedParams = validateQuery${pascalName}Params(params)
    const result = await ${pascalName}Service.list(auth.session.tenantId, validatedParams)

    // Audit log for list access
    await AuditLogger.logPhiRead({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.${pascalName.toUpperCase()},
      endpoint: '/api/v1/${name}',
      method: 'GET',
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: \\\`Listed ${name}s with \\\${result.data?.length || 0} results\\\`,
    })

    return successResponse(result)
  } catch (error) {
    return handleError(error)
  }
}

// POST /api/v1/${name}
async function handlePost(req: Request) {
  const auth = await verifyAuth()
  if (auth.error) return auth.error

  try {
    const rawBody = await req.json()
    
    // Sanitize input before validation
    const sanitizedBody = await sanitizeRequestBody(rawBody, {
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      ipAddress: extractIpAddress(req),
      endpoint: '/api/v1/${name}',
    })
    const data = validateCreate${pascalName}Request(sanitizedBody)
    
    const result = await ${pascalName}Service.create(auth.session.tenantId, auth.session.userId, data)

    // Audit log for create
    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.${pascalName.toUpperCase()},
      resourceId: result.id,
      operation: 'create',
      endpoint: '/api/v1/${name}',
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      newValues: { name: data.name },
      description: \\\`Created ${name}: \\\${data.name}\\\`,
    })

    return successResponse(result, 201)
  } catch (error) {
    return handleError(error)
  }
}

// ============================================================================
// ERROR HANDLER
// ============================================================================

function handleError(error: unknown) {
  console.error('[${pascalName} API] Error:', error instanceof Error ? error.message : 'Unknown error')
  
  if (error instanceof ZodError) {
    const firstError = error.errors[0]
    return errorResponse('VALIDATION_ERROR', firstError.message, 400, { field: firstError.path.join('.') })
  }
  if (is${pascalName}Error(error)) {
    return NextResponse.json(error.toResponse(), { status: error.statusCode })
  }
  if (error instanceof Error) {
    if (error.message.includes('not found')) return errorResponse('NOT_FOUND', 'Resource not found', 404)
    if (error.message.includes('already exists')) return errorResponse('CONFLICT', 'Resource already exists', 409)
  }
  return errorResponse('INTERNAL_ERROR', 'An error occurred', 500)
}

// ============================================================================
// EXPORTS WITH RATE LIMITING
// ============================================================================

export const GET = withRateLimit(handleGet as (...args: unknown[]) => Promise<Response>, HospitalRateLimitPresets.settings)
export const POST = withRateLimit(handlePost as (...args: unknown[]) => Promise<Response>, HospitalRateLimitPresets.settings)
`;

  return writeFile(outputPath, content, FILE_LIMITS.apiRoute);
}

export function generateApiRouteById(config: GeneratorConfig, outputPath: string): boolean {
  const { pascalName, name } = config;

  const content = `/**
 * ${pascalName} API Routes (by ID)
 * Location: apps/hospital/app/api/v1/${name}/[id]/route.ts
 * 
 * SECURITY: Rate limiting, audit logging, input sanitization enabled
 */

import { NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { ZodError } from 'zod'
import { withRateLimit, HospitalRateLimitPresets } from '@healthai/services'
import { 
  AuditLogger, 
  AuditResource,
  extractIpAddress,
  extractUserAgent,
  sanitizeRequestBody 
} from '@/lib/security'
import { ${pascalName}Service } from '@/services/${name}/${name}.service'
import { validateUpdate${pascalName}Request } from '@/services/${name}'
import { is${pascalName}Error } from '@/services/${name}'

type RouteContext = { params: Promise<{ id: string }> }

// ============================================================================
// RESPONSE HELPERS
// ============================================================================

function successResponse<T>(data: T, status: number = 200) {
  return NextResponse.json({ success: true, data }, { status })
}

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json({ 
    success: false, 
    error: { code, message, timestamp: new Date().toISOString() } 
  }, { status })
}

// ============================================================================
// AUTH MIDDLEWARE
// ============================================================================

async function verifyAuth() {
  const session = await getServerSession()
  if (!session) return { error: errorResponse('UNAUTHORIZED', 'Authentication required', 401) }
  if (session.portal !== 'hospital') return { error: errorResponse('FORBIDDEN', 'Hospital portal access required', 403) }
  return { session }
}

// ============================================================================
// ROUTE HANDLERS
// ============================================================================

// GET /api/v1/${name}/[id]
async function handleGetById(req: Request, context: RouteContext) {
  const auth = await verifyAuth()
  if (auth.error) return auth.error

  try {
    const { id } = await context.params
    const result = await ${pascalName}Service.getById(auth.session.tenantId, id)

    await AuditLogger.logPhiRead({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.${pascalName.toUpperCase()},
      resourceId: id,
      endpoint: \\\`/api/v1/${name}/\\\${id}\\\`,
      method: 'GET',
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: \\\`Retrieved ${name}: \\\${id}\\\`,
    })

    return successResponse(result)
  } catch (error) {
    return handleError(error)
  }
}

// PUT /api/v1/${name}/[id]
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
      endpoint: \\\`/api/v1/${name}/\\\${id}\\\`,
    })
    const data = validateUpdate${pascalName}Request(sanitizedBody)
    
    const result = await ${pascalName}Service.update(auth.session.tenantId, auth.session.userId, id, data)

    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.${pascalName.toUpperCase()},
      resourceId: id,
      operation: 'update',
      endpoint: \\\`/api/v1/${name}/\\\${id}\\\`,
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      newValues: data,
      description: \\\`Updated ${name}: \\\${id}\\\`,
    })

    return successResponse(result)
  } catch (error) {
    return handleError(error)
  }
}

// DELETE /api/v1/${name}/[id]
async function handleDelete(req: Request, context: RouteContext) {
  const auth = await verifyAuth()
  if (auth.error) return auth.error

  try {
    const { id } = await context.params
    await ${pascalName}Service.delete(auth.session.tenantId, auth.session.userId, id)

    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: AuditResource.${pascalName.toUpperCase()},
      resourceId: id,
      operation: 'delete',
      endpoint: \\\`/api/v1/${name}/\\\${id}\\\`,
      ipAddress: extractIpAddress(req),
      userAgent: extractUserAgent(req),
      description: \\\`Deleted ${name}: \\\${id}\\\`,
    })

    return successResponse({ deleted: true })
  } catch (error) {
    return handleError(error)
  }
}

// ============================================================================
// ERROR HANDLER
// ============================================================================

function handleError(error: unknown) {
  if (error instanceof ZodError) return errorResponse('VALIDATION_ERROR', error.errors[0].message, 400)
  if (is${pascalName}Error(error)) return NextResponse.json(error.toResponse(), { status: error.statusCode })
  if (error instanceof Error && error.message.includes('not found')) return errorResponse('NOT_FOUND', 'Resource not found', 404)
  return errorResponse('INTERNAL_ERROR', 'An error occurred', 500)
}

// ============================================================================
// EXPORTS WITH RATE LIMITING
// ============================================================================

export const GET = withRateLimit(
  ((req: Request, ctx: RouteContext) => handleGetById(req, ctx)) as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.settings
)
export const PUT = withRateLimit(
  ((req: Request, ctx: RouteContext) => handlePut(req, ctx)) as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.settings
)
export const DELETE = withRateLimit(
  ((req: Request, ctx: RouteContext) => handleDelete(req, ctx)) as (...args: unknown[]) => Promise<Response>,
  HospitalRateLimitPresets.settings
)
`;

  return writeFile(outputPath, content, FILE_LIMITS.apiRoute);
}
