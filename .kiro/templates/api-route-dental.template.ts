/**
 * Dental API Route Template
 * 
 * MANDATORY: All dental API routes MUST follow this exact structure
 * 
 * CRITICAL RULES:
 * 1. Use getCurrentUser() for authentication
 * 2. Always validate user.tenantId exists
 * 3. Use dental services ONLY (from @healthai/services/dental/*)
 * 4. Never access database directly
 * 5. Always use rate limiting
 * 6. Follow RESTful conventions
 * 
 * AI AGENT RULES:
 * 1. Copy this template exactly
 * 2. Fill in the [PLACEHOLDERS]
 * 3. Use dental services only
 * 4. No raw database queries
 * 5. Proper error handling
 * 6. Clear JSDoc comments
 */

import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { [DentalServiceName], withRateLimit, RateLimitPresets } from '@healthai/services'
import { z } from 'zod'

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * Request validation schema
 * Define ALL expected request fields here
 */
const [RequestSchema] = z.object({
  // Required fields
  // [fieldName]: z.[type]().[constraints]('[error_message]'),
  
  // Optional fields
  // [fieldName]: z.[type]().[constraints]().optional(),
  
  // Dental-specific fields
  // toothNumber: z.number().int().min(1).max(32).optional(),
  // surfaces: z.array(z.enum(['M', 'O', 'D', 'B', 'L'])).optional(),
  // procedureCode: z.string().optional(),
  
  // Example:
  // patientId: z.string().uuid('Invalid patient ID'),
  // providerId: z.string().uuid('Invalid provider ID'),
  // startTime: z.string().datetime('Invalid date format'),
  // duration: z.number().int().positive('Duration must be positive'),
})

/**
 * Query parameter validation schema (if applicable)
 */
const [QuerySchema] = z.object({
  // Pagination
  page: z.string()
    .transform(val => parseInt(val, 10))
    .pipe(z.number().int().positive())
    .optional()
    .default('1'),
  
  limit: z.string()
    .transform(val => parseInt(val, 10))
    .pipe(z.number().int().positive().max(100))
    .optional()
    .default('10'),
  
  // Filters
  // [filterName]: z.string().optional(),
  
  // Dental-specific filters
  // toothNumber: z.string()
  //   .transform(val => parseInt(val, 10))
  //   .pipe(z.number().int().min(1).max(32))
  //   .optional(),
  // procedureCode: z.string().optional(),
})

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Route context type (for dynamic routes)
 */
type RouteContext = {
  params: Promise<{
    // [paramName]: string
    // Example: id: string
    // Example: patientId: string
  }>
}

// ============================================================================
// SECTION 3: HANDLER FUNCTIONS (Required)
// ============================================================================

/**
 * GET /api/v1/[RESOURCE_PATH]
 * 
 * Description: [WHAT_THIS_API_DOES]
 * 
 * Authentication: Required
 * Authorization: [WHO_CAN_ACCESS]
 * 
 * Query Parameters:
 * - page: Page number (default: 1)
 * - limit: Records per page (default: 10)
 * - [filterName]: [DESCRIPTION]
 * 
 * Response:
 * - 200: Success with data
 * - 401: Unauthorized
 * - 500: Server error
 * 
 * Rate Limit: 60 requests/minute
 */
async function getHandler(
  req: NextRequest,
  context?: RouteContext
): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication (Required)
  // ------------------------------------------------------------------------
  const user = await getCurrentUser()
  if (!user || !user.tenantId) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }

  // ------------------------------------------------------------------------
  // Step 2: Authorization (If role-based)
  // ------------------------------------------------------------------------
  // if (!user.roles.includes('[REQUIRED_ROLE]')) {
  //   return NextResponse.json(
  //     { error: 'Insufficient permissions' },
  //     { status: 403 }
  //   )
  // }

  // ------------------------------------------------------------------------
  // Step 3: Extract and Validate Input
  // ------------------------------------------------------------------------
  try {
    // Extract URL params (if dynamic route)
    // const { [paramName] } = await context!.params

    // Extract and validate query params
    const { searchParams } = new URL(req.url)
    const queryValidation = [QuerySchema].safeParse({
      page: searchParams.get('page'),
      limit: searchParams.get('limit'),
      // [filterName]: searchParams.get('[filterName]'),
    })

    if (!queryValidation.success) {
      return NextResponse.json(
        { 
          error: 'Validation error', 
          details: queryValidation.error.errors 
        },
        { status: 400 }
      )
    }

    const { page, limit, ...filters } = queryValidation.data

    // ------------------------------------------------------------------------
    // Step 4: Call Dental Service (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    const result = await [DentalServiceName].findManyPaginated(
      user.tenantId,
      filters,
      page,
      limit
    )

    // ------------------------------------------------------------------------
    // Step 5: Return Response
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
    // Step 6: Error Handling
    // ------------------------------------------------------------------------
    console.error(`[API] Error in GET /api/v1/[RESOURCE_PATH]:`, error)

    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/v1/[RESOURCE_PATH]
 * 
 * Description: [WHAT_THIS_API_DOES]
 * 
 * Authentication: Required
 * Authorization: [WHO_CAN_ACCESS]
 * 
 * Request Body:
 * - [fieldName]: [DESCRIPTION]
 * 
 * Response:
 * - 201: Created successfully
 * - 400: Validation error
 * - 401: Unauthorized
 * - 409: Conflict (duplicate)
 * - 500: Server error
 * 
 * Rate Limit: 30 requests/minute
 */
async function postHandler(
  req: NextRequest,
  context?: RouteContext
): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication (Required)
  // ------------------------------------------------------------------------
  const user = await getCurrentUser()
  if (!user || !user.tenantId) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }

  // ------------------------------------------------------------------------
  // Step 2: Authorization (If role-based)
  // ------------------------------------------------------------------------
  // if (!user.roles.includes('[REQUIRED_ROLE]')) {
  //   return NextResponse.json(
  //     { error: 'Insufficient permissions' },
  //     { status: 403 }
  //   )
  // }

  // ------------------------------------------------------------------------
  // Step 3: Extract and Validate Input
  // ------------------------------------------------------------------------
  try {
    // Extract and validate request body
    const body = await req.json()
    const validation = [RequestSchema].safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { 
          error: 'Validation error', 
          details: validation.error.errors 
        },
        { status: 400 }
      )
    }

    const data = validation.data

    // ------------------------------------------------------------------------
    // Step 4: Call Dental Service (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    const result = await [DentalServiceName].create(
      user.tenantId,
      data
    )

    // ------------------------------------------------------------------------
    // Step 5: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(
      {
        id: result.id,
        message: '[Resource] created successfully',
        ...result
      },
      { status: 201 }
    )

  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 6: Error Handling
    // ------------------------------------------------------------------------
    console.error(`[API] Error in POST /api/v1/[RESOURCE_PATH]:`, error)

    if (error instanceof Error) {
      // Handle specific error types
      if (error.message.includes('already exists')) {
        return NextResponse.json(
          { error: 'Resource already exists' },
          { status: 409 }
        )
      }

      if (error.message.includes('not found')) {
        return NextResponse.json(
          { error: 'Related resource not found' },
          { status: 404 }
        )
      }

      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/v1/[RESOURCE_PATH]/:id
 * 
 * Description: [WHAT_THIS_API_DOES]
 * 
 * Authentication: Required
 * Authorization: [WHO_CAN_ACCESS]
 * 
 * URL Parameters:
 * - id: Resource ID
 * 
 * Request Body:
 * - [fieldName]: [DESCRIPTION]
 * 
 * Response:
 * - 200: Updated successfully
 * - 400: Validation error
 * - 401: Unauthorized
 * - 404: Not found
 * - 500: Server error
 * 
 * Rate Limit: 30 requests/minute
 */
async function putHandler(
  req: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication (Required)
  // ------------------------------------------------------------------------
  const user = await getCurrentUser()
  if (!user || !user.tenantId) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }

  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input
  // ------------------------------------------------------------------------
  try {
    // Extract URL params
    const { id } = await context.params

    // Extract and validate request body
    const body = await req.json()
    const validation = [RequestSchema].partial().safeParse(body)

    if (!validation.success) {
      return NextResponse.json(
        { 
          error: 'Validation error', 
          details: validation.error.errors 
        },
        { status: 400 }
      )
    }

    const data = validation.data

    // ------------------------------------------------------------------------
    // Step 3: Call Dental Service (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    const result = await [DentalServiceName].update(
      user.tenantId,
      id,
      data
    )

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(
      {
        id: result.id,
        message: '[Resource] updated successfully',
        ...result
      },
      { status: 200 }
    )

  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error(`[API] Error in PUT /api/v1/[RESOURCE_PATH]/:id:`, error)

    if (error instanceof Error) {
      if (error.message.includes('not found')) {
        return NextResponse.json(
          { error: 'Resource not found' },
          { status: 404 }
        )
      }

      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/v1/[RESOURCE_PATH]/:id
 * 
 * Description: [WHAT_THIS_API_DOES]
 * 
 * Authentication: Required
 * Authorization: [WHO_CAN_ACCESS]
 * 
 * URL Parameters:
 * - id: Resource ID
 * 
 * Response:
 * - 200: Deleted successfully
 * - 401: Unauthorized
 * - 404: Not found
 * - 500: Server error
 * 
 * Rate Limit: 30 requests/minute
 */
async function deleteHandler(
  req: NextRequest,
  context: RouteContext
): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication (Required)
  // ------------------------------------------------------------------------
  const user = await getCurrentUser()
  if (!user || !user.tenantId) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    )
  }

  // ------------------------------------------------------------------------
  // Step 2: Authorization (If role-based)
  // ------------------------------------------------------------------------
  // if (!user.roles.includes('admin')) {
  //   return NextResponse.json(
  //     { error: 'Only admins can delete resources' },
  //     { status: 403 }
  //   )
  // }

  // ------------------------------------------------------------------------
  // Step 3: Extract Input
  // ------------------------------------------------------------------------
  try {
    // Extract URL params
    const { id } = await context.params

    // ------------------------------------------------------------------------
    // Step 4: Call Dental Service (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    await [DentalServiceName].delete(
      user.tenantId,
      id
    )

    // ------------------------------------------------------------------------
    // Step 5: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(
      {
        id,
        message: '[Resource] deleted successfully'
      },
      { status: 200 }
    )

  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 6: Error Handling
    // ------------------------------------------------------------------------
    console.error(`[API] Error in DELETE /api/v1/[RESOURCE_PATH]/:id:`, error)

    if (error instanceof Error) {
      if (error.message.includes('not found')) {
        return NextResponse.json(
          { error: 'Resource not found' },
          { status: 404 }
        )
      }

      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      )
    }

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
 * Export handlers with rate limiting
 * 
 * Rate Limit Presets:
 * - RateLimitPresets.general (60 req/min) - For GET requests
 * - RateLimitPresets.userManagement (30 req/min) - For POST/PUT/DELETE
 * - RateLimitPresets.strict (10 req/min) - For sensitive operations
 */
export const GET = withRateLimit(
  getHandler,
  RateLimitPresets.general
)

export const POST = withRateLimit(
  postHandler,
  RateLimitPresets.userManagement
)

export const PUT = withRateLimit(
  putHandler,
  RateLimitPresets.userManagement
)

export const DELETE = withRateLimit(
  deleteHandler,
  RateLimitPresets.userManagement
)

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [ ] Section 1: Validation schemas defined
// [ ] Section 2: Types defined (if needed)
// [ ] Section 3: Handler functions complete
// [ ] Section 4: Exported with rate limiting
// [ ] Authentication check present
// [ ] Authorization check (if needed)
// [ ] Input validation present
// [ ] Dental service used (NO raw DB)
// [ ] Error handling complete
// [ ] JSDoc comments complete
// [ ] No business logic in handler
// [ ] No raw database queries
// [ ] Tenant isolation enforced
// [ ] Proper status codes
// [ ] Clear error messages

// ============================================================================
// DENTAL-SPECIFIC RULES
// ============================================================================
// ✅ Uses getCurrentUser() for auth
// ✅ Validates user.tenantId exists
// ✅ Uses dental services only
// ✅ No raw database access
// ✅ Proper error handling
// ✅ Rate limiting applied
// ✅ RESTful conventions followed
// ✅ Pagination support (GET)
// ✅ Validation for all inputs
// ✅ Clear JSDoc comments
