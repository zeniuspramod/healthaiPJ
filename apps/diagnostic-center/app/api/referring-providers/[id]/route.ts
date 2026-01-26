// ============================================================================
// ALL IMPORTS AT THE TOP - NO CODE BETWEEN IMPORTS
// ============================================================================
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  ReferringProviderService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Route context type
 */
type RouteContext = {
  params: Promise<{ id: string }>;
};

// ============================================================================
// SECTION 2: HANDLER FUNCTIONS
// ============================================================================

/**
 * GET /api/referring-providers/[id]
 *
 * Description: Retrieve a single referring provider with statistics
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Params: id (provider ID)
 *
 * Response:
 * - 200: Provider details with statistics
 * - 401: Unauthorized
 * - 404: Provider not found
 * - 500: Internal server error
 *
 * Rate Limit: 60 requests/minute (general)
 */
async function getProviderHandler(
  req: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  try {
    // Step 1: Extract and validate parameters
    const { id } = await context.params;

    // Step 2: Get tenant context
    const user = await getCurrentUser();
    if (!user || !user.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Step 3: Call service method
    const { provider, stats } = await ReferringProviderService.getProviderStats(
      user.tenantId,
      id,
    );

    // Step 4: Return response
    return NextResponse.json({ provider, stats });
  } catch (error: any) {
    // Step 5: Handle errors
    console.error("Error fetching provider:", error);

    if (error.message === "Provider not found") {
      return NextResponse.json(
        { error: "Provider not found" },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 },
    );
  }
}

/**
 * PUT /api/referring-providers/[id]
 *
 * Description: Update an existing referring provider
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Params: id (provider ID)
 * - Body: UpdateReferringProviderInput (partial update)
 *
 * Response:
 * - 200: Success response
 * - 401: Unauthorized
 * - 404: Provider not found or access denied
 * - 500: Internal server error
 *
 * Rate Limit: 30 requests/minute (user management)
 */
async function updateProviderHandler(
  req: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  try {
    // Step 1: Extract and validate parameters
    const { id } = await context.params;
    const body = await req.json();

    // Step 2: Get tenant context
    const user = await getCurrentUser();
    if (!user || !user.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Step 3: Call service method
    await ReferringProviderService.updateProvider(user.tenantId, id, body);

    // Step 4: Return response
    return NextResponse.json({ success: true });
  } catch (error: any) {
    // Step 5: Handle errors
    console.error("Error updating provider:", error);

    if (error.message === "Provider not found or access denied") {
      return NextResponse.json(
        { error: "Provider not found or access denied" },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/referring-providers/[id]
 *
 * Description: Deactivate a referring provider (soft delete)
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Params: id (provider ID)
 *
 * Response:
 * - 200: Success response
 * - 401: Unauthorized
 * - 404: Provider not found or access denied
 * - 500: Internal server error
 *
 * Rate Limit: 30 requests/minute (user management)
 */
async function deleteProviderHandler(
  req: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  try {
    // Step 1: Extract and validate parameters
    const { id } = await context.params;

    // Step 2: Get tenant context
    const user = await getCurrentUser();
    if (!user || !user.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Step 3: Call service method
    await ReferringProviderService.deactivateProvider(user.tenantId, id);

    // Step 4: Return response
    return NextResponse.json({ success: true });
  } catch (error: any) {
    // Step 5: Handle errors
    console.error("Error deactivating provider:", error);

    if (error.message === "Provider not found or access denied") {
      return NextResponse.json(
        { error: "Provider not found or access denied" },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { error: "Internal Server Error", details: error.message },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 3: EXPORT WITH RATE LIMITING
// ============================================================================

/**
 * Export handlers with rate limiting
 */
export const GET = withRateLimit(getProviderHandler, RateLimitPresets.general);
export const PUT = withRateLimit(
  updateProviderHandler,
  RateLimitPresets.userManagement,
);
export const DELETE = withRateLimit(
  deleteProviderHandler,
  RateLimitPresets.userManagement,
);
