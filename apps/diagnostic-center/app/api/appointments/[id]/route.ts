import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  UnifiedAppointmentService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

/**
 * Route context type for dynamic route parameter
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
 * GET /api/appointments/[id]
 * Retrieve a single appointment by ID
 *
 * Description: Retrieves complete appointment details including patient information.
 * Verifies tenant ownership to ensure data isolation.
 *
 * Authentication: Required
 * Authorization: Diagnostic center staff only
 *
 * URL Parameters:
 * - id (required): Appointment ID
 *
 * Response:
 * - 200: Appointment object with patient details
 * - 401: Unauthorized - User not authenticated or missing tenant ID
 * - 404: Not Found - Appointment not found or doesn't belong to tenant
 * - 500: Internal server error
 *
 * PWA: Cached with NetworkFirst strategy
 * Rate Limit: 60 requests/minute
 */
async function getHandler(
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

  try {
    // ------------------------------------------------------------------------
    // Step 2: Extract and Validate Input
    // ------------------------------------------------------------------------
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        { error: "Appointment ID is required" },
        { status: 400 },
      );
    }

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const appointment = await UnifiedAppointmentService.getAppointmentById(
      user.tenantId,
      id,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    if (!appointment) {
      return NextResponse.json(
        { error: "Appointment not found" },
        { status: 404 },
      );
    }

    return NextResponse.json(appointment, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in GET /api/appointments/[id]:", error);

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
// SECTION 3: EXPORT WITH RATE LIMITING
// ============================================================================

/**
 * Export GET handler with rate limiting
 */
export const GET = withRateLimit(getHandler, RateLimitPresets.general);
