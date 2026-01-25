import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  LabOrderService,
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
// SECTION 2: POST HANDLER (Cancel - Soft Delete)
// ============================================================================

/**
 * POST /api/lab-orders/[id]/cancel
 *
 * Description: Cancel a lab order (soft delete - sets status to "cancelled")
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Params: id (lab order ID)
 *
 * Response:
 * - 200: { success: true, order: LabOrder }
 * - 400: Cannot cancel order in current status
 * - 401: Unauthorized
 * - 404: Lab order not found
 * - 500: Internal server error
 *
 * Rate Limit: General (60 req/min)
 */
async function cancelLabOrderHandler(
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
    const tenantId = user.tenantId;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (NO raw DB queries)
    // ------------------------------------------------------------------------
    const cancelledOrder = await LabOrderService.cancelLabOrder(tenantId, id);

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json({
      success: true,
      order: cancelledOrder,
    });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error cancelling lab order:", error);

    if (error instanceof Error) {
      // Handle specific error types
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Lab order not found" },
          { status: 404 },
        );
      }

      if (error.message.includes("Cannot cancel")) {
        return NextResponse.json({ error: error.message }, { status: 400 });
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
// SECTION 3: DELETE HANDLER (Hard Delete)
// ============================================================================

/**
 * DELETE /api/lab-orders/[id]/cancel
 *
 * Description: Permanently delete a lab order and all related records
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Params: id (lab order ID)
 *
 * Response:
 * - 200: { success: true, message: "Lab order deleted successfully" }
 * - 400: Can only delete pending or collected orders
 * - 401: Unauthorized
 * - 404: Lab order not found
 * - 500: Internal server error
 *
 * Business Logic:
 * - Only allows deletion of orders with status "pending" or "collected"
 * - Deletes all related records: Payment, LabOrderItem, SampleTracking, LabResult
 * - All deletions are performed in a transaction for atomicity
 */
async function deleteLabOrderHandler(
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
    const tenantId = user.tenantId;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (NO raw DB queries)
    // ------------------------------------------------------------------------
    const result = await LabOrderService.deleteLabOrder(tenantId, id);

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error deleting lab order:", error);

    if (error instanceof Error) {
      // Handle specific error types
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Lab order not found" },
          { status: 404 },
        );
      }

      if (error.message.includes("Can only delete")) {
        return NextResponse.json({ error: error.message }, { status: 400 });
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
// SECTION 3: EXPORTS WITH RATE LIMITING
// ============================================================================

/**
 * Export POST handler with rate limiting
 * Using general preset (60 req/min)
 */
export const POST = withRateLimit(
  cancelLabOrderHandler,
  RateLimitPresets.general,
);

/**
 * Export DELETE handler with rate limiting
 * Using general preset (60 req/min)
 */
export const DELETE = withRateLimit(
  deleteLabOrderHandler,
  RateLimitPresets.general,
);
