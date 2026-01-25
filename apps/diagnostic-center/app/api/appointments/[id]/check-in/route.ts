/**
 * Appointment Check-in API Route
 *
 * FOLLOWS: api-template.ts structure
 */

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  UnifiedAppointmentService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Route context type (for dynamic routes)
 */
type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

// ============================================================================
// SECTION 2: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * POST /api/appointments/[id]/check-in
 *
 * Description: Check in a patient for their appointment and create associated lab order
 *
 * Authentication: Required
 * Authorization: Diagnostic center staff only
 *
 * Request:
 * - Params: id (appointment ID)
 *
 * Response:
 * - 200: Appointment checked in successfully with lab order created
 * - 401: Unauthorized (no valid session)
 * - 404: Appointment not found
 * - 500: Server error
 *
 * Rate Limit: 60 requests per minute
 */
async function checkInAppointmentHandler(
  req: NextRequest,
  context: RouteContext,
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
    // Extract URL params
    const { id } = await context.params;

    if (!id) {
      return NextResponse.json(
        { error: "Appointment ID is required" },
        { status: 400 },
      );
    }

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    const result = await UnifiedAppointmentService.checkInAppointment(
      user.tenantId,
      id,
    );

    // ------------------------------------------------------------------------
    // Step 4: Emit Socket.IO Events (Side Effects)
    // ------------------------------------------------------------------------
    try {
      const { SocketEvents } = await import("@/lib/socket/socket-events");
      SocketEvents.emitAppointmentCheckedIn(user.tenantId, result.appointment);

      if (result.labOrder) {
        SocketEvents.emitLabOrderCreated(user.tenantId, result.labOrder);
      }
    } catch (socketError) {
      // Log socket errors but don't fail the request
      console.warn("Socket.IO event emission failed:", socketError);
    }

    // ------------------------------------------------------------------------
    // Step 5: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(result.appointment, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 6: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/appointments/[id]/check-in:", error);

    // Handle specific error types
    if (error instanceof Error) {
      // Not found error
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Appointment not found" },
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
// SECTION 3: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export handler with rate limiting
 */
export const POST = withRateLimit(
  checkInAppointmentHandler,
  RateLimitPresets.general,
);
