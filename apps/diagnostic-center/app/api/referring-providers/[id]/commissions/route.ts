import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  CommissionService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// SECTION 2: TYPE DEFINITIONS
// ============================================================================

/**
 * Route context type
 */
type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

// ============================================================================
// SECTION 3: HANDLER FUNCTION
// ============================================================================

/**
 * GET /api/referring-providers/[id]/commissions
 *
 * Description: Get commission entries and statistics for a referring provider
 *
 * Authentication: Required
 * Authorization: All authenticated users
 *
 * Request:
 * - Params: id (provider ID)
 *
 * Response:
 * - 200: { commissions: CommissionEntry[], stats: CommissionStats }
 * - 401: Unauthorized
 * - 404: Provider not found
 * - 500: Server error
 *
 * PWA: No cache (financial data)
 * Rate Limit: 60 requests per minute (general)
 */
async function getCommissionsHandler(
  req: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input
  // ------------------------------------------------------------------------
  try {
    const { id: providerId } = await context.params;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const result = await CommissionService.getProviderCommissionsWithStats(
      user.tenantId,
      providerId,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(result, {
      status: 200,
    });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error(
      "[API] Error in /api/referring-providers/[id]/commissions:",
      error,
    );

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Provider not found" },
          { status: 404 },
        );
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING
// ============================================================================

/**
 * Export handler with rate limiting
 * Using general preset (60 req/min)
 */
export const GET = withRateLimit(
  getCommissionsHandler,
  RateLimitPresets.general,
);
