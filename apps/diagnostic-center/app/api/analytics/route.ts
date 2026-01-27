/**
 * Analytics API Route
 *
 * MANDATORY: Follows api-template.ts structure
 */

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  DiagnosticAnalyticsService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { subDays } from "date-fns";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS
// ============================================================================

/**
 * Query parameter validation schema
 */
const QuerySchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS
// ============================================================================

/**
 * Route context type (not used for this route, but included for template compliance)
 */
type RouteContext = {
  params: Promise<Record<string, never>>;
};

// ============================================================================
// SECTION 3: HANDLER FUNCTION
// ============================================================================

/**
 * GET /api/analytics
 *
 * Description: Retrieves analytics data including revenue, tests, patients, and appointments
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenantId
 *
 * Request:
 * - Body: None
 * - Query: startDate (optional), endDate (optional)
 * - Params: None
 *
 * Response:
 * - 200: Analytics data with revenue, tests, patients, and appointments
 * - 401: Unauthorized - missing or invalid authentication
 * - 500: Internal server error
 *
 * PWA: No caching (real-time data)
 * Rate Limit: 60 requests per minute
 */
async function getAnalyticsHandler(
  req: NextRequest,
  context?: RouteContext,
): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication (Required for protected routes)
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input (Required)
  // ------------------------------------------------------------------------
  try {
    // Extract query params
    const { searchParams } = new URL(req.url);
    const startDate = searchParams.get("startDate")
      ? new Date(searchParams.get("startDate")!)
      : subDays(new Date(), 30);
    const endDate = searchParams.get("endDate")
      ? new Date(searchParams.get("endDate")!)
      : new Date();

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    const result = await DiagnosticAnalyticsService.getAnalytics(
      user.tenantId,
      startDate,
      endDate,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(result, {
      status: 200,
    });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error(`[API] Error in /api/analytics:`, error);

    // Handle specific error types
    if (error instanceof Error) {
      // Known error types
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Resource not found" },
          { status: 404 },
        );
      }

      // Generic error
      return NextResponse.json({ error: error.message }, { status: 500 });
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
 * Using general preset: 60 requests per minute
 */
export const GET = withRateLimit(getAnalyticsHandler, RateLimitPresets.general);
