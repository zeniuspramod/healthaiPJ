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
 * GET /api/referring-providers/[id]/referrals
 *
 * Description: Retrieve recent referrals for a provider with pagination
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Params: id (provider ID)
 * - Query: page (optional, default: 1), pageSize (optional, default: 10)
 *
 * Response:
 * - 200: Paginated list of referrals with metadata
 * - 401: Unauthorized
 * - 404: Provider not found
 * - 500: Internal server error
 *
 * Rate Limit: 60 requests/minute (general)
 */
async function getReferralsHandler(
  req: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  try {
    // Step 1: Extract and validate parameters
    const { id } = await context.params;
    const { searchParams } = new URL(req.url);
    const page = parseInt(searchParams.get("page") || "1", 10);
    const pageSize = parseInt(searchParams.get("pageSize") || "10", 10);

    // Step 2: Get tenant context
    const user = await getCurrentUser();
    if (!user || !user.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Step 3: Call service method
    const result = await ReferringProviderService.getProviderReferrals(
      user.tenantId,
      id,
      page,
      pageSize,
    );

    // Step 4: Return response
    return NextResponse.json(result);
  } catch (error: any) {
    // Step 5: Handle errors
    console.error("Error fetching provider referrals:", error);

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

// ============================================================================
// SECTION 3: EXPORT WITH RATE LIMITING
// ============================================================================

/**
 * Export handler with rate limiting
 */
export const GET = withRateLimit(getReferralsHandler, RateLimitPresets.general);
