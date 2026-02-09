/**
 * Auth User API Route - Hospital Portal
 *
 * Returns the current authenticated user's information.
 * Used by client components to display user details in the header.
 *
 * SECURITY FEATURES:
 * - Rate limiting via @healthai/services
 * - Session validation via auth gateway
 */

import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  CrossPortalSessionService,
  UserResolverService,
  withRateLimit,
} from "@healthai/services";

// ============================================================================
// SECTION 1: RESPONSE HELPERS
// ============================================================================

function successResponse<T>(data: T, status: number = 200) {
  return NextResponse.json(data, { status });
}

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json(
    {
      success: false,
      error: { code, message, timestamp: new Date().toISOString() },
    },
    { status },
  );
}

// ============================================================================
// SECTION 2: ROUTE HANDLER
// ============================================================================

/**
 * GET /api/auth/user
 *
 * Description: Get current authenticated user info
 * Authentication: Required (via auth_token cookie)
 * Rate Limit: 60 requests per 15 minutes (user profile is fetched frequently)
 */
async function handleGet(_req: NextRequest) {
  try {
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get("auth_token")?.value;

    if (!sessionToken) {
      return errorResponse("UNAUTHORIZED", "Not authenticated", 401);
    }

    const session =
      await CrossPortalSessionService.validateSession(sessionToken);

    if (!session) {
      return errorResponse("UNAUTHORIZED", "Invalid session", 401);
    }

    // Get user details from the appropriate portal
    let userDetails = {
      firstName: "",
      lastName: "",
      tenantName: null as string | null,
    };

    try {
      userDetails = await UserResolverService.getUserDetails(
        session.userId,
        session.targetPortal,
        session.tenantId,
      );
    } catch (e) {
      // Log warning but don't fail - use session data as fallback
      console.warn("[Auth User] Failed to resolve user details:", e);
    }

    // Build full name with proper fallback
    const firstName = userDetails.firstName || "";
    const lastName = userDetails.lastName || "";
    const fullName = `${firstName} ${lastName}`.trim() || session.email;

    return successResponse({
      user: {
        id: session.userId,
        email: session.email,
        firstName,
        lastName,
        name: fullName,
        role: session.role,
        tenantId: session.tenantId,
        tenantName: userDetails.tenantName,
        tenantType: session.tenantType,
        image: null,
      },
    });
  } catch (error) {
    console.error(
      "[Auth User] Error:",
      error instanceof Error ? error.message : "Unknown error",
    );
    return errorResponse("INTERNAL_ERROR", "An error occurred", 500);
  }
}

// ============================================================================
// SECTION 3: EXPORTS WITH RATE LIMITING
// ============================================================================

// User profile is fetched frequently, so use a relaxed limit
// 60 requests per 15 minutes
export const GET = withRateLimit(
  handleGet as (...args: unknown[]) => Promise<Response>,
  {
    windowMs: 15 * 60 * 1000,
    maxRequests: 60,
    message: "Too many requests",
  },
);
