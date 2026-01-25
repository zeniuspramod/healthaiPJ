/**
 * Appointment Confirmation API Route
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
 * POST /api/appointments/[id]/confirm
 * Confirm an appointment
 *
 * Description: Updates appointment status to confirmed. Typically used
 * by voice agents or patient portal to confirm scheduled appointments.
 *
 * Authentication: Required
 * Authorization: Diagnostic center staff or patient
 *
 * Request:
 * - Params: id (appointment ID)
 *
 * Response:
 * - 200: Appointment confirmed successfully
 * - 401: Unauthorized - User not authenticated or missing tenant ID
 * - 404: Appointment not found
 * - 500: Internal server error
 *
 * Rate Limit: 30 requests/minute
 */
async function confirmAppointmentHandler(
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
    const appointment = await UnifiedAppointmentService.confirmAppointment(
      user.tenantId,
      id,
    );

    // ------------------------------------------------------------------------
    // Step 4: Emit Socket.IO Events (Side Effects)
    // ------------------------------------------------------------------------
    try {
      const { SocketEvents } = await import("@/lib/socket/socket-events");
      SocketEvents.emitAppointmentConfirmed(user.tenantId, appointment);
    } catch (socketError) {
      // Log socket errors but don't fail the request
      console.warn("Socket.IO event emission failed:", socketError);
    }

    // ------------------------------------------------------------------------
    // Step 5: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(appointment, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 6: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in POST /api/appointments/[id]/confirm:", error);

    if (error instanceof Error) {
      // Not found errors
      if (error.message.includes("not found")) {
        return NextResponse.json({ error: error.message }, { status: 404 });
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
// SECTION 3: EXPORT WITH RATE LIMITING
// ============================================================================

/**
 * Export POST handler with rate limiting
 */
export const POST = withRateLimit(
  confirmAppointmentHandler,
  RateLimitPresets.userManagement,
);
