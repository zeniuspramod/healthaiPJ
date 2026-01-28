/**
 * User Password Reset API Route
 * Handles password reset initiation for users
 */

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  UserService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Route context type for dynamic routes
 */
type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

// ============================================================================
// SECTION 2: HANDLER FUNCTION
// ============================================================================

/**
 * POST /api/users/[id]/reset-password
 *
 * Description: Initiate password reset for a user by generating a reset token and sending email
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenantId (admin/manager roles typically)
 *
 * Request:
 * - Params: id - User ID to reset password for
 *
 * Response:
 * - 200: Password reset initiated successfully
 * - 400: Bad request - User is inactive or tenant context missing
 * - 401: Unauthorized - Missing or invalid authentication
 * - 404: Not found - User does not exist or belongs to different tenant
 * - 500: Internal server error
 *
 * Side Effects:
 * - Generates secure reset token
 * - Stores token in VerificationToken table with 24-hour expiry
 * - Sends password reset email to user with reset link
 *
 * PWA: No caching
 * Rate Limit: 3 requests per 15 minutes (passwordReset - to prevent abuse)
 */
async function resetPasswordHandler(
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
    const { id } = await context.params;

    // Validate tenant context
    if (!user.tenantId) {
      return NextResponse.json(
        { error: "Tenant context required" },
        { status: 400 },
      );
    }

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    await UserService.initiatePasswordReset(user.tenantId, id);

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(
      {
        success: true,
        message:
          "Password reset initiated. User will receive an email with reset instructions.",
      },
      { status: 200 },
    );
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in POST /api/users/[id]/reset-password:", error);

    if (error instanceof Error) {
      // Handle specific error cases
      if (
        error.message.includes("not found") ||
        error.message.includes("unauthorized")
      ) {
        return NextResponse.json({ error: "User not found" }, { status: 404 });
      }

      if (error.message.includes("inactive")) {
        return NextResponse.json(
          { error: "Cannot reset password for inactive user" },
          { status: 400 },
        );
      }

      if (error.message.includes("Identity not found")) {
        return NextResponse.json(
          { error: "User authentication identity not found" },
          { status: 404 },
        );
      }

      return NextResponse.json(
        { error: "Error initiating password reset", details: error.message },
        { status: 500 },
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 3: EXPORT WITH RATE LIMITING
// ============================================================================

/**
 * Export POST handler with password reset rate limiting (3 req/15min) to prevent abuse
 */
export const POST = withRateLimit(
  resetPasswordHandler,
  RateLimitPresets.passwordReset,
);
