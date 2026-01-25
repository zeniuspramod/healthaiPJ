/**
 * API Route: POST /api/imaging-orders/[id]/release
 *
 * Release a verified imaging report to patient
 *
 * Authentication: Required
 * Authorization: Diagnostic center staff
 *
 * Request:
 * - Body: { deliveryMode?: string }
 *
 * Response:
 * - 200: Report released successfully
 * - 400: Validation error
 * - 401: Unauthorized
 * - 404: Order not found
 * - 500: Server error
 *
 * PWA: No cache
 * Rate Limit: 30 req/min
 */

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  ImagingOrderService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS
// ============================================================================

/**
 * Request validation schema
 */
const ReleaseRequestSchema = z.object({
  deliveryMode: z.string().optional().default("portal"),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS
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
// SECTION 3: HANDLER FUNCTION
// ============================================================================

/**
 * POST /api/imaging-orders/[id]/release
 *
 * Release a verified imaging report to patient
 */
async function releaseReportHandler(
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

    const body = await req.json().catch(() => ({}));
    const validation = ReleaseRequestSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    const { deliveryMode } = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const result = await ImagingOrderService.releaseReport(
      user.tenantId,
      orderId,
      deliveryMode,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(
      {
        success: true,
        order: result,
      },
      { status: 200 },
    );
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error releasing imaging report:", error);

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Imaging order not found" },
          { status: 404 },
        );
      }

      if (error.message.includes("Only verified")) {
        return NextResponse.json({ error: error.message }, { status: 400 });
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
// SECTION 4: EXPORT WITH RATE LIMITING
// ============================================================================

export const POST = withRateLimit(
  releaseReportHandler,
  RateLimitPresets.userManagement,
);
