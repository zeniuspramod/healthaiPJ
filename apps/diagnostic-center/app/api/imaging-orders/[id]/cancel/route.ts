import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  ImagingOrderService,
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
 * POST /api/imaging-orders/[id]/cancel
 *
 * Description: Cancel an imaging order (soft delete - sets status to "cancelled")
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Params: id (imaging order ID)
 *
 * Response:
 * - 200: { success: true, order: ImagingOrder }
 * - 400: Cannot cancel order in current status
 * - 401: Unauthorized
 * - 404: Imaging order not found
 * - 500: Internal server error
 *
 * Business Logic:
 * - Sets order status to "cancelled"
 * - Updates associated payment records to "cancelled" status
 * - Preserves all data for audit trail
 *
 * Rate Limit: General (60 req/min)
 */
async function cancelImagingOrderHandler(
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
    const cancelledOrder = await ImagingOrderService.cancelImagingOrder(
      tenantId,
      id,
    );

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
    console.error("[API] Error cancelling imaging order:", error);

    if (error instanceof Error) {
      // Handle specific error types
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Imaging order not found" },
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
 * DELETE /api/imaging-orders/[id]/cancel
 *
 * Description: Permanently delete an imaging order and all related records
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Params: id (imaging order ID)
 *
 * Response:
 * - 200: { success: true, message: "Imaging order deleted successfully" }
 * - 400: Can only delete scheduled orders
 * - 401: Unauthorized
 * - 404: Imaging order not found
 * - 500: Internal server error
 *
 * Business Logic:
 * - Only allows deletion of orders with status "scheduled"
 * - Deletes all related records: Payment, ImagingOrderItem, ImagingOrderHistory
 * - All deletions are performed in a transaction for atomicity
 */
async function deleteImagingOrderHandler(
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
    const result = await ImagingOrderService.deleteImagingOrder(tenantId, id);

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error deleting imaging order:", error);

    if (error instanceof Error) {
      // Handle specific error types
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Imaging order not found" },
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
  cancelImagingOrderHandler,
  RateLimitPresets.general,
);

/**
 * Export DELETE handler with rate limiting
 * Using general preset (60 req/min)
 */
export const DELETE = withRateLimit(
  deleteImagingOrderHandler,
  RateLimitPresets.general,
);
