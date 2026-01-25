/**
 * API Route: GET /api/imaging-orders/[id]
 *
 * Get imaging order by ID with full details
 *
 * Authentication: Required
 * Authorization: Diagnostic center staff
 *
 * Response:
 * - 200: Imaging order with patient, items, and referring provider
 * - 401: Unauthorized
 * - 404: Order not found
 * - 500: Server error
 *
 * PWA: No cache (real-time data)
 * Rate Limit: 60 req/min
 */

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
 * Route context type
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
 * GET /api/imaging-orders/[id]
 *
 * Get imaging order by ID with full details
 */
async function getImagingOrderHandler(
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
    const { id: orderId } = await context.params;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const order = await ImagingOrderService.getOrderWithDetails(
      user.tenantId,
      orderId,
    );

    if (!order) {
      return NextResponse.json(
        { error: "Imaging order not found" },
        { status: 404 },
      );
    }

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(order, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error fetching imaging order:", error);

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Imaging order not found" },
          { status: 404 },
        );
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

/**
 * PATCH /api/imaging-orders/[id]
 *
 * Update imaging order (for report upload)
 */
async function updateImagingOrderHandler(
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
    const { id: orderId } = await context.params;
    const body = await req.json();

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    // If report is being uploaded (has findings/impression), set radiologistId
    if (body.findings || body.impression) {
      body.radiologistId = user.id;
    }

    const updatedOrder = await ImagingOrderService.updateImagingOrder(
      user.tenantId,
      orderId,
      body,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(updatedOrder, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error updating imaging order:", error);

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Imaging order not found" },
          { status: 404 },
        );
      }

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

export const GET = withRateLimit(
  getImagingOrderHandler,
  RateLimitPresets.general,
);

export const PATCH = withRateLimit(
  updateImagingOrderHandler,
  RateLimitPresets.userManagement,
);
