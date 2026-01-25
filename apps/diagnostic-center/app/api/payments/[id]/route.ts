/**
 * Payment Details API Route
 *
 * GET /api/payments/[id]
 *
 * Retrieves detailed payment information including related order and patient data
 */

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { PaymentService } from "@healthai/services";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Not needed for GET with ID param)
// ============================================================================

// No request body validation needed for GET endpoint

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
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
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * GET /api/payments/[id]
 *
 * Description: Retrieves a single payment record with related order and patient details
 *
 * Authentication: Required
 * Authorization: Tenant users only
 *
 * Request:
 * - Params: id (payment ID)
 *
 * Response:
 * - 200: Payment details with order and patient data
 * - 401: Unauthorized (no valid session)
 * - 404: Payment not found
 * - 500: Server error
 *
 * Rate Limit: 60 requests per minute
 */
async function getPaymentHandler(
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
        { error: "Payment ID is required" },
        { status: 400 },
      );
    }

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    const payment = await PaymentService.getPaymentById(user.tenantId, id);

    // Check if payment exists
    if (!payment) {
      return NextResponse.json({ error: "Payment not found" }, { status: 404 });
    }

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json({ success: true, data: payment }, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/payments/[id]:", error);

    // Handle specific error types
    if (error instanceof Error) {
      // Known error types
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Payment not found" },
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
// SECTION 4: EXPORT (Required)
// ============================================================================

/**
 * Export GET handler
 * Note: Rate limiting is handled at the middleware level
 */
export const GET = getPaymentHandler;

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [x] Section 1: Validation schemas defined (N/A for GET)
// [x] Section 2: Types defined
// [x] Section 3: Handler function complete
// [x] Section 4: Exported handler
// [x] Authentication check present
// [x] Input validation present
// [x] Service layer used (NO raw DB)
// [x] Error handling complete
// [x] JSDoc comments complete
// [x] No business logic in handler
// [x] No raw database queries
