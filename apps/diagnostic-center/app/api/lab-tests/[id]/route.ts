import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  LabTestService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Route context type for dynamic route parameter
 */
type RouteContext = {
  params: Promise<{ id: string }>;
};

// ============================================================================
// SECTION 2: HANDLER FUNCTIONS
// ============================================================================

/**
 * GET /api/lab-tests/[id]
 *
 * Description: Retrieve a single lab test by ID
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenantId
 *
 * Request:
 * - Params: id (lab test ID)
 *
 * Response:
 * - 200: Lab test object with equipment relation
 * - 401: Unauthorized (missing or invalid authentication)
 * - 404: Lab test not found or doesn't belong to tenant
 * - 500: Internal server error
 *
 * Rate Limit: 60 requests per minute (general)
 */
async function getLabTestByIdHandler(
  request: NextRequest,
  context: RouteContext,
) {
  try {
    // ------------------------------------------------------------------------
    // Step 1: Authentication
    // ------------------------------------------------------------------------
    const user = await getCurrentUser();
    if (!user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // ------------------------------------------------------------------------
    // Step 2: Extract and Validate Parameters
    // ------------------------------------------------------------------------
    const { id } = await context.params;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (NO raw DB queries)
    // ------------------------------------------------------------------------
    const test = await LabTestService.getLabTestById(user.tenantId, id);

    // ------------------------------------------------------------------------
    // Step 4: Handle Not Found
    // ------------------------------------------------------------------------
    if (!test) {
      return NextResponse.json(
        { error: "Lab test not found" },
        { status: 404 },
      );
    }

    // ------------------------------------------------------------------------
    // Step 5: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(test);
  } catch (error: any) {
    // ------------------------------------------------------------------------
    // Step 6: Error Handling
    // ------------------------------------------------------------------------
    console.error("Error fetching lab test:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch lab test" },
      { status: 500 },
    );
  }
}

/**
 * PUT /api/lab-tests/[id]
 *
 * Description: Update an existing lab test
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenantId
 *
 * Request:
 * - Params: id (lab test ID)
 * - Body: Lab test update data (all fields optional)
 *
 * Response:
 * - 200: Updated lab test object
 * - 401: Unauthorized (missing or invalid authentication)
 * - 404: Lab test not found or doesn't belong to tenant
 * - 500: Internal server error
 *
 * Rate Limit: 30 requests per minute (user management)
 */
async function updateLabTestHandler(
  request: NextRequest,
  context: RouteContext,
) {
  try {
    // ------------------------------------------------------------------------
    // Step 1: Authentication
    // ------------------------------------------------------------------------
    const user = await getCurrentUser();
    if (!user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // ------------------------------------------------------------------------
    // Step 2: Extract and Validate Parameters
    // ------------------------------------------------------------------------
    const { id } = await context.params;
    const body = await request.json();

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (NO raw DB queries)
    // ------------------------------------------------------------------------
    const test = await LabTestService.updateLabTest(user.tenantId, id, body);

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(test);
  } catch (error: any) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("Error updating lab test:", error);

    if (error.message === "Lab test not found") {
      return NextResponse.json(
        { error: "Lab test not found" },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { error: error.message || "Failed to update lab test" },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/lab-tests/[id]
 *
 * Description: Delete a lab test
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenantId
 *
 * Request:
 * - Params: id (lab test ID)
 *
 * Response:
 * - 200: Success confirmation
 * - 401: Unauthorized (missing or invalid authentication)
 * - 404: Lab test not found or doesn't belong to tenant
 * - 500: Internal server error
 *
 * Rate Limit: 30 requests per minute (user management)
 */
async function deleteLabTestHandler(
  request: NextRequest,
  context: RouteContext,
) {
  try {
    // ------------------------------------------------------------------------
    // Step 1: Authentication
    // ------------------------------------------------------------------------
    const user = await getCurrentUser();
    if (!user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // ------------------------------------------------------------------------
    // Step 2: Extract and Validate Parameters
    // ------------------------------------------------------------------------
    const { id } = await context.params;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (NO raw DB queries)
    // ------------------------------------------------------------------------
    await LabTestService.deleteLabTest(user.tenantId, id);

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json({ success: true });
  } catch (error: any) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("Error deleting lab test:", error);

    if (error.message === "Lab test not found") {
      return NextResponse.json(
        { error: "Lab test not found" },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { error: error.message || "Failed to delete lab test" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 3: EXPORTS WITH RATE LIMITING
// ============================================================================

/**
 * Export GET handler with rate limiting
 * General rate limit: 60 requests per minute
 */
export const GET = withRateLimit(
  getLabTestByIdHandler,
  RateLimitPresets.general,
);

/**
 * Export PUT handler with rate limiting
 * User management rate limit: 30 requests per minute
 */
export const PUT = withRateLimit(
  updateLabTestHandler,
  RateLimitPresets.userManagement,
);

/**
 * Export DELETE handler with rate limiting
 * User management rate limit: 30 requests per minute
 */
export const DELETE = withRateLimit(
  deleteLabTestHandler,
  RateLimitPresets.userManagement,
);
