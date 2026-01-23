/**
 * API Route Template
 * 
 * MANDATORY: All API routes MUST follow this exact structure
 * 
 * AI AGENT RULES:
 * 1. Copy this template exactly
 * 2. Fill in the [PLACEHOLDERS]
 * 3. Do NOT add extra sections
 * 4. Do NOT remove any sections
 * 5. Do NOT change the order of sections
 * 6. Do NOT add business logic (put in service)
 * 7. Do NOT add raw database queries (use service)
 */

import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { [ServiceName], withRateLimit, RateLimitPresets } from '@healthai/services'
import { z } from 'zod'

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * Request validation schema
 * Define ALL expected request fields here
 */
const [RequestSchema] = z.object({
  // [FIELD_NAME]: z.[TYPE]().[CONSTRAINTS](),
  // Example: name: z.string().min(1, 'Name is required'),
})

/**
 * Query parameter validation schema (if applicable)
 */
const [QuerySchema] = z.object({
  // [PARAM_NAME]: z.[TYPE]().optional(),
  // Example: page: z.string().optional(),
})

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Route context type (for dynamic routes)
 */
type RouteContext = {
  params: Promise<{
    // [PARAM_NAME]: string
    // Example: id: string
  }>
}

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * [HTTP_METHOD] /api/[ROUTE_PATH]
 * 
 * Description: [WHAT_THIS_API_DOES]
 * 
 * Authentication: Required/Optional
 * Authorization: [WHO_CAN_ACCESS]
 * 
 * Request:
 * - Body: [DESCRIBE_BODY]
 * - Query: [DESCRIBE_QUERY_PARAMS]
 * - Params: [DESCRIBE_URL_PARAMS]
 * 
 * Response:
 * - 200: [SUCCESS_RESPONSE]
 * - 400: [VALIDATION_ERROR]
 * - 401: [UNAUTHORIZED]
 * - 404: [NOT_FOUND]
 * - 500: [SERVER_ERROR]
 * 
 * PWA: [CACHE_STRATEGY]
 * Rate Limit: [REQUESTS_PER_MINUTE]
 */
async function [handlerName](
  req: NextRequest,
  context?: RouteContext
): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication (Required for protected routes)
  // ------------------------------------------------------------------------
  const user = await getCurrentUser()
  if (!user || !user.tenantId) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }

  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input (Required)
  // ------------------------------------------------------------------------
  try {
    // Extract URL params (if dynamic route)
    // const { [paramName] } = await context!.params

    // Extract query params (if applicable)
    // const { searchParams } = new URL(req.url)
    // const [paramName] = searchParams.get('[paramName]')

    // Extract and validate request body (if POST/PUT/PATCH)
    // const body = await req.json()
    // const validation = [RequestSchema].safeParse(body)
    // if (!validation.success) {
    //   return NextResponse.json(
    //     { error: 'Validation error', details: validation.error.errors },
    //     { status: 400 }
    //   )
    // }
    // const data = validation.data

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    const result = await [ServiceName].[methodName](
      user.tenantId,
      // [PASS_VALIDATED_DATA]
    )

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(
      result,
      {
        status: 200,
        headers: {
          // Add cache headers if applicable
          // 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120'
        }
      }
    )

  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error(`[API] Error in [ROUTE_PATH]:`, error)

    // Handle specific error types
    if (error instanceof Error) {
      // Known error types
      if (error.message.includes('not found')) {
        return NextResponse.json(
          { error: 'Resource not found' },
          { status: 404 }
        )
      }
      
      // Generic error
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      )
    }

    // Unknown error
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export handler with rate limiting
 * Choose appropriate rate limit preset:
 * - RateLimitPresets.general (60 req/min)
 * - RateLimitPresets.userManagement (30 req/min)
 * - RateLimitPresets.strict (10 req/min)
 */
export const [HTTP_METHOD] = withRateLimit(
  [handlerName],
  RateLimitPresets.[PRESET]
)

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [ ] Section 1: Validation schemas defined
// [ ] Section 2: Types defined (if needed)
// [ ] Section 3: Handler function complete
// [ ] Section 4: Exported with rate limiting
// [ ] Authentication check present
// [ ] Input validation present
// [ ] Service layer used (NO raw DB)
// [ ] Error handling complete
// [ ] JSDoc comments complete
// [ ] No business logic in handler
// [ ] No raw database queries

// ============================================================================
// EXAMPLE USAGE
// ============================================================================

/*
// Example: GET /api/tests

import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { LabTestService, withRateLimit, RateLimitPresets } from '@healthai/services'

async function getTestsHandler(req: NextRequest): Promise<NextResponse> {
  const user = await getCurrentUser()
  if (!user || !user.tenantId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const tests = await LabTestService.findMany(user.tenantId, {
      isActive: true,
      includeParameters: true
    })

    return NextResponse.json(tests)
  } catch (error) {
    console.error('[API] Error fetching tests:', error)
    return NextResponse.json(
      { error: 'Failed to fetch tests' },
      { status: 500 }
    )
  }
}

export const GET = withRateLimit(getTestsHandler, RateLimitPresets.general)
*/
