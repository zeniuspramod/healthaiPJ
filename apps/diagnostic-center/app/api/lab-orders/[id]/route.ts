import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  LabOrderService,
  SampleConsolidationService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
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
// SECTION 2: HANDLER FUNCTIONS
// ============================================================================

/**
 * GET /api/lab-orders/[id]
 *
 * Description: Retrieve a single lab order by ID with all related data.
 *              Optionally includes consolidated sample requirements when
 *              query parameter ?includeSamples=true is provided.
 *
 * Authentication: Required
 * Authorization: User must belong to the same tenant as the lab order
 *
 * Request:
 * - Params: id (lab order ID)
 * - Query: includeSamples=true (optional) - includes consolidated sample requirements
 *
 * Response:
 * - 200: Lab order object with patient, items, results, samples, and optionally consolidatedSamples
 * - 401: Unauthorized (no valid session)
 * - 404: Lab order not found or access denied
 * - 500: Server error
 *
 * Rate Limit: General (60 req/min)
 */
async function getLabOrderByIdHandler(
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

    // Extract query parameter for optional sample consolidation
    const { searchParams } = new URL(req.url);
    const includeSamples = searchParams.get("includeSamples") === "true";

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (NO raw DB queries)
    // ------------------------------------------------------------------------
    const order = await LabOrderService.getLabOrderById(user.tenantId, id);

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    // Optionally add consolidated samples when requested
    if (includeSamples) {
      // Extract tests from order items (both individual tests and package tests)
      const tests = order.items.flatMap((item) => {
        if (item.test) {
          return [
            {
              id: item.test.id,
              name: item.test.name,
              sampleType: item.test.sampleType,
              container: item.test.container,
              sampleVolume: item.test.sampleVolume,
            },
          ];
        }
        if (item.package) {
          return item.package.tests.map((pt: any) => ({
            id: pt.test.id,
            name: pt.test.name,
            sampleType: pt.test.sampleType,
            container: pt.test.container,
            sampleVolume: pt.test.sampleVolume,
          }));
        }
        return [];
      });

      // Consolidate samples using service layer
      const consolidatedSamples =
        SampleConsolidationService.consolidateSamples(tests);

      // Add consolidated samples to response
      (order as any).consolidatedSamples = consolidatedSamples;
    }

    return NextResponse.json(order, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/lab-orders/[id]:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

/**
 * PATCH /api/lab-orders/[id]
 *
 * Description: Update lab order workflow status
 *
 * Authentication: Required
 * Authorization: User must belong to the same tenant as the lab order
 *
 * Request:
 * - Params: id (lab order ID)
 * - Body: { action: string } (workflow action)
 *
 * Response:
 * - 200: Updated lab order
 * - 400: Invalid action
 * - 401: Unauthorized
 * - 500: Server error
 *
 * Rate Limit: General (60 req/min)
 */
async function updateLabOrderHandler(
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
    const body = await req.json();
    const { action } = body;

    const tenantId = user.tenantId;
    const userId = user.id;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (NO raw DB queries)
    // ------------------------------------------------------------------------
    let result;

    switch (action) {
      case "start_collection":
        result = await LabOrderService.markSampleCollectionStarted(
          tenantId,
          id,
          userId,
        );
        break;

      case "complete_collection":
        result = await LabOrderService.markSampleCollected(
          tenantId,
          id,
          userId,
        );
        break;

      case "start_processing":
        result = await LabOrderService.markProcessingStarted(
          tenantId,
          id,
          userId,
        );
        break;

      case "complete_processing":
        result = await LabOrderService.markProcessingCompleted(
          tenantId,
          id,
          userId,
        );
        break;

      case "verify_results":
        result = await LabOrderService.markResultsVerified(
          tenantId,
          id,
          userId,
        );
        break;

      case "release_results":
        result = await LabOrderService.markResultsReleased(
          tenantId,
          id,
          userId,
        );
        break;

      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    // Emit Socket.IO event for real-time updates
    try {
      const { SocketEvents } = await import("@/lib/socket/socket-events");
      SocketEvents.emitQueueItemAdded(tenantId, {
        queueToken: result.queueToken || "",
        patientId: result.patientId,
        orderId: result.id,
        type: "lab",
      });

      // Trigger full refresh
      const { emitQueueUpdate } = await import("@/lib/socket-server");
      emitQueueUpdate(tenantId, { type: "lab" });
    } catch (socketError) {
      console.error("Socket.IO event failed:", socketError);
      // Don't fail the request if socket fails
    }

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/lab-orders/[id]:", error);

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
// SECTION 3: EXPORTS WITH RATE LIMITING
// ============================================================================

/**
 * Export GET handler with rate limiting
 * Using general preset (60 req/min)
 */
export const GET = withRateLimit(
  getLabOrderByIdHandler,
  RateLimitPresets.general,
);

/**
 * Export PATCH handler with rate limiting
 * Using general preset (60 req/min)
 */
export const PATCH = withRateLimit(
  updateLabOrderHandler,
  RateLimitPresets.general,
);
