/**
 * Appointment Payment API Route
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
 * POST /api/appointments/[id]/payment
 * Process payment for appointment
 *
 * Description: Creates a payment record and updates the associated lab order
 * and appointment status. Uses PaymentService for centralized payment handling.
 *
 * Authentication: Required
 * Authorization: Diagnostic center staff only
 *
 * Request:
 * - Params: id (appointment ID)
 * - Body: { amount: number, paymentMethod: "CASH" | "CARD" | "UPI" | "PARTIAL" }
 *
 * Response:
 * - 200: Payment processed successfully
 * - 400: Missing required fields
 * - 401: Unauthorized - User not authenticated or missing tenant ID
 * - 404: Appointment or lab order not found
 * - 500: Internal server error
 *
 * Rate Limit: 30 requests/minute
 */
async function processPaymentHandler(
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
    const { id: appointmentId } = await context.params;
    const body = await req.json();
    const { amount, paymentMethod, status } = body;

    if (!appointmentId) {
      return NextResponse.json(
        { error: "Appointment ID is required" },
        { status: 400 },
      );
    }

    if (!amount || !paymentMethod) {
      return NextResponse.json(
        { error: "Missing required fields: amount, paymentMethod" },
        { status: 400 },
      );
    }

    // Validate payment method
    const validMethods = ["CASH", "CARD", "UPI", "PARTIAL"];
    if (!validMethods.includes(paymentMethod)) {
      return NextResponse.json(
        {
          error: `Invalid payment method. Must be one of: ${validMethods.join(", ")}`,
        },
        { status: 400 },
      );
    }

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const result = await UnifiedAppointmentService.processPayment(
      user.tenantId,
      appointmentId,
      {
        amount,
        paymentMethod,
      },
      user.id,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in POST /api/appointments/[id]/payment:", error);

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
  processPaymentHandler,
  RateLimitPresets.userManagement,
);
