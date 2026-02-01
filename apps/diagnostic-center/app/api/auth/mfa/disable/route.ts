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

// No validation schema needed - no request body

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

// No additional types needed

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * POST /api/auth/mfa/disable
 *
 * Description: Disable MFA for authenticated user
 *
 * Authentication: Required
 * Authorization: Any authenticated user
 *
 * Request Body: None
 *
 * Response:
 * - 200: { success: true }
 * - 401: Unauthorized
 * - 500: Internal server error
 *
 * Rate Limit: 5 requests/15 minutes (auth preset)
 */
async function disableMfaHandler(req: NextRequest): Promise<NextResponse> {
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
    await AuthIdentityService.disableMfa(session.email);

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error disabling MFA:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to disable MFA" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export handler with rate limiting
 * Auth preset: 5 requests per 15 minutes
 */
export const POST = withRateLimit(disableMfaHandler, RateLimitPresets.auth);
