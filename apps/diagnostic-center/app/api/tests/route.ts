import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  TestCatalogService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS
// ============================================================================

// No request body or query parameters for this endpoint

// ============================================================================
// SECTION 2: TYPE DEFINITIONS
// ============================================================================

// No dynamic route parameters for this endpoint

// ============================================================================
// SECTION 3: HANDLER FUNCTION
// ============================================================================

/**
 * GET /api/tests
 *
 * Description: Fetch unified test catalog including lab tests, packages, and imaging services
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenant
 *
 * Request:
 * - Body: None
 * - Query: None
 * - Params: None
 *
 * Response:
 * - 200: Array of unified test catalog items (tests, packages, imaging)
 * - 401: Unauthorized (missing or invalid authentication)
 * - 500: Internal server error
 *
 * PWA: Cached with NetworkFirst strategy
 * Rate Limit: 60 requests/minute
 */
async function getTestsHandler(req: NextRequest): Promise<NextResponse> {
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
  // No input validation needed for this endpoint

  try {
    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (NO raw DB queries)
    // ------------------------------------------------------------------------
    const catalog = await TestCatalogService.getTests(user.tenantId);

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(catalog, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/tests:", error);

    // Handle specific error types
    if (error instanceof Error) {
      // Generic error
      return NextResponse.json(
        { error: "Internal Server Error", details: error.message },
        { status: 500 },
      );
    }

    // Unknown error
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
 * Using general preset: 60 requests/minute
 */
export const GET = withRateLimit(getTestsHandler, RateLimitPresets.general);
