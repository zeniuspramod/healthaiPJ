/**
 * API Route Template - Hospital Portal
 * 
 * MANDATORY: All API routes MUST follow this exact structure
 * 
 * SECURITY FEATURES (Built-in):
 * - Rate limiting via @healthai/services
 * - Audit logging via @/lib/security
 * - Input sanitization via @/lib/security
 * - Tenant isolation via session
 * 
 * AI AGENT RULES:
 * 1. Copy this template exactly
 * 2. Fill in the [PLACEHOLDERS]
 * 3. Do NOT add extra sections
 * 4. Do NOT remove any sections
 * 5. Do NOT change the order of sections
 * 6. Do NOT add business logic (put in service)
 * 7. Do NOT add raw database queries (use service)
 * 8. Import Service directly from file, NOT from barrel export
 */

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from '@/lib/auth'
import { ZodError } from 'zod'
import { withRateLimit, HospitalRateLimitPresets } from '@healthai/services'
import { AuditLogger, sanitizeRequestBody } from '@/lib/security'
// Import service directly - NOT from barrel export
import { [PascalName]Service } from '@/services/[name]/[name].service'
import { 
  validate[PascalName]Request,
  [camelName]RequestSchema 
} from '@/services/[name]/[name].contract'
import { is[PascalName]Error } from '@/services/[name]/[name].errors'

// ============================================================================
// SECTION 1: RESPONSE HELPERS (Required)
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
// SECTION 2: AUTH MIDDLEWARE (Required)
// ============================================================================

async function verifyAuth(req: NextRequest) {
  const session = await getServerSession()
  if (!session) return { error: errorResponse('UNAUTHORIZED', 'Authentication required', 401) }
  if (session.portal !== 'hospital') return { error: errorResponse('FORBIDDEN', 'Hospital portal access required', 403) }
  return { session, ip: req.headers.get('x-forwarded-for') || 'unknown' }
}

// ============================================================================
// SECTION 3: ROUTE HANDLERS (Required)
// ============================================================================

/**
 * GET /api/v1/[name]
 * 
 * Description: List [name] with pagination
 * Authentication: Required
 * Rate Limit: HospitalRateLimitPresets.phiAccess (50 req/min)
 */
async function handleGet(req: NextRequest) {
  const auth = await verifyAuth(req)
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
    
    const result = await [PascalName]Service.list(auth.session.tenantId, params)

    // Audit log for list access
    await AuditLogger.logPhiRead({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: '[name]',
      endpoint: '/api/v1/[name]',
      method: 'GET',
      ipAddress: auth.ip,
    })

    return successResponse(result)
  } catch (error) {
    return handleError(error)
  }
}

/**
 * POST /api/v1/[name]
 * 
 * Description: Create new [name]
 * Authentication: Required
 * Rate Limit: HospitalRateLimitPresets.settings (10 req/min)
 */
async function handlePost(req: NextRequest) {
  const auth = await verifyAuth(req)
  if (auth.error) return auth.error

  try {
    const rawBody = await req.json()
    
    // Sanitize input before validation
    const sanitizedBody = sanitizeRequestBody(rawBody, [camelName]RequestSchema)
    const data = validate[PascalName]Request(sanitizedBody)
    
    const result = await [PascalName]Service.create(
      auth.session.tenantId, 
      auth.session.userId, 
      data
    )

    // Audit log for create
    await AuditLogger.logPhiWrite({
      tenantId: auth.session.tenantId,
      userId: auth.session.userId,
      resource: '[name]',
      resourceId: result.id,
      operation: 'create',
      endpoint: '/api/v1/[name]',
      ipAddress: auth.ip,
    })

    return successResponse(result, 201)
  } catch (error) {
    return handleError(error)
  }
}

// ============================================================================
// SECTION 4: ERROR HANDLER (Required)
// ============================================================================

function handleError(error: unknown) {
  console.error('[[PascalName] API] Error:', error instanceof Error ? error.message : 'Unknown error')
  
  if (error instanceof ZodError) {
    const firstError = error.errors[0]
    return errorResponse('VALIDATION_ERROR', firstError.message, 400, { field: firstError.path.join('.') })
  }
  if (is[PascalName]Error(error)) {
    return NextResponse.json(error.toResponse(), { status: error.statusCode })
  }
  if (error instanceof Error) {
    if (error.message.includes('not found')) return errorResponse('NOT_FOUND', 'Resource not found', 404)
    if (error.message.includes('already exists')) return errorResponse('CONFLICT', 'Resource already exists', 409)
  }
  return errorResponse('INTERNAL_ERROR', 'An error occurred', 500)
}

// ============================================================================
// SECTION 5: EXPORTS WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Rate Limit Presets (from @healthai/services):
 * - HospitalRateLimitPresets.phiAccess (50 req/min) - Patient data access
 * - HospitalRateLimitPresets.settings (10 req/min) - Config changes
 * - HospitalRateLimitPresets.billing (30 req/min) - Financial operations
 * - HospitalRateLimitPresets.reports (10 req/min) - Report generation
 * - HospitalRateLimitPresets.emergency (100 req/min) - Critical care
 * - HospitalRateLimitPresets.opdQueue (80 req/min) - OPD workflows
 * - HospitalRateLimitPresets.prescription (30 req/min) - Rx creation
 */
export const GET = withRateLimit(handleGet, HospitalRateLimitPresets.phiAccess)
export const POST = withRateLimit(handlePost, HospitalRateLimitPresets.settings)

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [ ] Section 1: Response helpers defined
// [ ] Section 2: Auth middleware defined
// [ ] Section 3: Route handlers complete
// [ ] Section 4: Error handler complete
// [ ] Section 5: Exported with rate limiting
// [ ] Service imported directly (NOT from barrel)
// [ ] Input sanitization applied
// [ ] Audit logging implemented
// [ ] Tenant isolation enforced
// [ ] No business logic in handler
// [ ] No raw database queries
