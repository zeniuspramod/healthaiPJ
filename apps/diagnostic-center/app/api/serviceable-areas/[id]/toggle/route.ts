import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  withRateLimit,
  RateLimitPresets,
  DiagnosticServiceableAreaService,
} from "@healthai/services";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Route context type for dynamic route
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
 * PATCH /api/serviceable-areas/[id]/toggle
 *
 * Description: Toggles the active status of a serviceable area
 *
 * Authentication: Required
 * Authorization: Authenticated diagnostic center users
 *
 * Request:
 * - Params: id (serviceable area ID)
 *
 * Response:
 * - 200: Updated serviceable area with toggled isActive status
 * - 401: Unauthorized
 * - 404: Serviceable area not found
 * - 500: Internal server error
 *
 * Rate Limit: 30 requests/minute
 */
async function patchHandler(
  _req: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // ------------------------------------------------------------------------
    // Step 2: Extract Input
    // ------------------------------------------------------------------------
    const { id } = await context.params;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const area = await DiagnosticServiceableAreaService.toggleServiceableArea(
      user.tenantId,
      id,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(area);
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error toggling serviceable area:", error);

    // Handle specific error types
    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json({ error: error.message }, { status: 404 });
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to toggle serviceable area" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 3: EXPORT WITH RATE LIMITING
// ============================================================================

export const PATCH = withRateLimit(
  patchHandler,
  RateLimitPresets.userManagement,
);
