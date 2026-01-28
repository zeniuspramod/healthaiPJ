/**
 * API Route: GET /api/config
 *
 * MANDATORY: Follows api-template.ts structure
 */

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  DiagnosticConfigService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// SECTION 1: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * GET /api/config
 *
 * Description: Retrieve tenant configuration settings
 *
 * Authentication: Required
 * Authorization: Any authenticated user with tenantId
 *
 * Request:
 * - Body: None
 * - Query: None
 * - Params: None
 *
 * Response:
 * - 200: Configuration object with tenantName, timezone, currency, dateFormat
 * - 401: Unauthorized - missing or invalid authentication
 * - 500: Internal server error
 *
 * PWA: No caching (config may change)
 * Rate Limit: 60 requests per minute (general)
 */
async function getConfigHandler(req: NextRequest): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication (Required for protected routes)
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ------------------------------------------------------------------------
  // Step 2: Call Service Layer (Required - NO raw DB queries)
  // ------------------------------------------------------------------------
  try {
    const config = await DiagnosticConfigService.getConfig(user.tenantId);

    // ------------------------------------------------------------------------
    // Step 3: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(config, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 4: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/config:", error);

    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: "Error fetching config", details: errorMessage },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 2: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export handler with rate limiting
 * Config is fetched often but shouldn't be spammed
 */
export const GET = withRateLimit(getConfigHandler, RateLimitPresets.general);
