import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  StateService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS
// ============================================================================

/**
 * Query parameter validation schema
 */
const QuerySchema = z.object({
  countryCode: z.string().length(2).optional(),
});

// ============================================================================
// SECTION 2: HANDLER FUNCTION
// ============================================================================

/**
 * GET /api/states
 *
 * Description: Get list of states/provinces for a country
 *
 * Authentication: Required
 * Authorization: All authenticated users
 *
 * Request:
 * - Query: countryCode (optional, default: "IN")
 *
 * Response:
 * - 200: Array of states [{ id, code, name }]
 * - 401: Unauthorized
 * - 500: Server error
 *
 * PWA: Cached for 1 hour (public, s-maxage=3600)
 * Rate Limit: 60 requests per minute (general)
 */
async function getStatesHandler(req: NextRequest): Promise<NextResponse> {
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
    const { searchParams } = new URL(req.url);
    const countryCode = searchParams.get("countryCode") || undefined;

    // Validate query parameters
    const validation = QuerySchema.safeParse({ countryCode });
    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid country code", details: validation.error.errors },
        { status: 400 },
      );
    }

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const states = await StateService.findByCountry(user.tenantId, {
      countryCode: validation.data.countryCode,
    });

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(states, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/states:", error);

    if (error instanceof Error) {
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
 * Using general preset (60 req/min) as this is reference data
 */
export const GET = withRateLimit(getStatesHandler, RateLimitPresets.general);
