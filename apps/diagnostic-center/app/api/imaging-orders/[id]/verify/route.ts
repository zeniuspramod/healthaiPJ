/**
 * API Route: POST /api/imaging-orders/[id]/verify
 *
 * Verify or reject an imaging report
 *
 * Authentication: Required
 * Authorization: Radiologist/Verifier
 *
 * Request:
 * - Body: { action: 'verify' | 'reject', reason?: string }
 *
 * Response:
 * - 200: Report verified/rejected successfully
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
const VerifyRequestSchema = z.object({
  action: z.enum(["verify", "reject"], {
    required_error: "Action is required",
    invalid_type_error: 'Action must be either "verify" or "reject"',
  }),
  reason: z.string().optional(),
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
 * POST /api/imaging-orders/[id]/verify
 *
 * Verify or reject an imaging report
 */
async function verifyReportHandler(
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
    const validation = VerifyRequestSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    const { action, reason } = validation.data;

    // Validate reason is provided for reject action
    if (action === "reject" && (!reason || reason.trim().length === 0)) {
      return NextResponse.json(
        { error: "Rejection reason is required" },
        { status: 400 },
      );
    }

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    let result;

    if (action === "verify") {
      result = await ImagingOrderService.verifyReport(
        user.tenantId,
        orderId,
        user.id,
      );
    } else {
      result = await ImagingOrderService.rejectReport(
        user.tenantId,
        orderId,
        reason!,
        user.id,
      );
    }

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(
      {
        success: true,
        action,
        order: result,
      },
      { status: 200 },
    );
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error verifying/rejecting imaging report:", error);

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Imaging order not found" },
          { status: 404 },
        );
      }

      if (error.message.includes("Only draft")) {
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
  verifyReportHandler,
  RateLimitPresets.userManagement,
);
