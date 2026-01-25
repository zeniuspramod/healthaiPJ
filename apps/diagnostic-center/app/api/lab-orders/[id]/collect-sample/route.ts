import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  LabOrderService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS
// ============================================================================

/**
 * Sample collection request validation schema
 */
const CollectSampleRequestSchema = z.object({
  sampleType: z.string().min(1, "Sample type is required"),
  containerType: z.string().optional(),
  notes: z.string().optional(),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS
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
// SECTION 3: HANDLER FUNCTION
// ============================================================================

/**
 * POST /api/lab-orders/[id]/collect-sample
 *
 * Description: Collect a sample for a lab order and create sample tracking record
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Params: id (lab order ID)
 * - Body: { sampleType: string, containerType?: string, notes?: string }
 *
 * Response:
 * - 200: { success: true, sample: SampleTracking, order: LabOrder }
 * - 400: Validation error (invalid request data)
 * - 401: Unauthorized
 * - 403: Forbidden (tenant mismatch)
 * - 404: Lab order not found
 * - 500: Internal server error
 *
 * Business Logic:
 * - Generates unique barcode for sample
 * - Creates sample tracking record with chain of custody
 * - Updates lab order status to "collected"
 * - Emits Socket.IO event for real-time updates
 *
 * Rate Limit: 30 requests per minute (user management preset)
 */
async function collectSampleHandler(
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

    const validation = CollectSampleRequestSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid request data", details: validation.error.errors },
        { status: 400 },
      );
    }

    const { sampleType, containerType, notes } = validation.data;
    const tenantId = user.tenantId;
    const userId = user.id;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (NO raw DB queries)
    // ------------------------------------------------------------------------
    const result = await LabOrderService.collectSample(
      tenantId,
      orderId,
      userId,
      {
        sampleType,
        containerType,
        notes,
      },
    );

    // ------------------------------------------------------------------------
    // Step 4: Emit Socket.IO Event (Side Effect)
    // ------------------------------------------------------------------------
    try {
      const { SocketEvents } = await import("@/lib/socket/socket-events");
      SocketEvents.emitLabOrderCollected(tenantId, {
        orderId: result.order.id,
        orderNumber: result.orderNumber,
        patientName: result.patientName,
        barcodeNumber: result.sample.barcodeNumber,
      });
    } catch (socketError) {
      console.error("Socket.IO event failed:", socketError);
      // Don't fail the request if socket fails
    }

    // ------------------------------------------------------------------------
    // Step 5: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json({
      success: true,
      sample: result.sample,
      order: result.order,
    });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 6: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error collecting sample:", error);

    if (error instanceof Error) {
      // Handle specific error types
      if (error.message.includes("not found")) {
        return NextResponse.json({ error: "Order not found" }, { status: 404 });
      }

      if (error.message.includes("Forbidden")) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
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
// SECTION 4: EXPORT WITH RATE LIMITING
// ============================================================================

/**
 * Export handler with rate limiting
 * Using userManagement preset (30 req/min) for mutation operations
 */
export const POST = withRateLimit(
  collectSampleHandler,
  RateLimitPresets.userManagement,
);
