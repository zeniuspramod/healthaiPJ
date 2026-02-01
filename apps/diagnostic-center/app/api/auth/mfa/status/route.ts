import { NextRequest, NextResponse } from "next/server";
import {
  AuthIdentityService,
  CrossPortalSessionService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

// No validation schema needed - GET endpoint with no parameters

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

// No additional types needed

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * GET /api/auth/mfa/status
 *
 * Description: Get MFA status for authenticated user
 *
 * Authentication: Required
 * Authorization: Any authenticated user
 *
 * Request: None
 *
 * Response:
 * - 200: { enabled: boolean }
 * - 401: Unauthorized
 * - 404: User not found
 * - 500: Internal server error
 *
 * Rate Limit: 60 requests/minute (general preset)
 */
async function getMfaStatusHandler(req: NextRequest): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication (Required for protected routes)
  // ------------------------------------------------------------------------
  const authToken = req.cookies.get("auth_token")?.value;
  if (!authToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const session = await CrossPortalSessionService.validateSession(authToken);
  if (!session) {
    return NextResponse.json({ error: "Invalid session" }, { status: 401 });
  }

  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input (Required)
  // ------------------------------------------------------------------------
  try {
    // No input validation needed

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    const user = await AuthIdentityService.findIdentity(session.email);

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(
      { enabled: user.mfaEnabled },
      {
        status: 200,
        headers: {
          // Cache for 30 seconds, allow stale for 1 minute
          "Cache-Control": "private, s-maxage=30, stale-while-revalidate=60",
        },
      },
    );
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error getting MFA status:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to get MFA status" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export handler with rate limiting
 * General preset: 60 requests/minute
 */
export const GET = withRateLimit(getMfaStatusHandler, RateLimitPresets.general);
