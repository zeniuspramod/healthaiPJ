/**
 * API Route: POST /api/results/[id]/reject
 *
 * MANDATORY: Follows api-template.ts structure
 */

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  ResultService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { SocketEvents } from "@/lib/socket/socket-events";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * Request validation schema
 * Define ALL expected request fields here
 */
const RejectResultSchema = z.object({
  reason: z.string().min(1, "Rejection reason is required"),
});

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
 * POST /api/results/[id]/reject
 *
 * Description: Reject a lab result and revert order to processing status
 *
 * Authentication: Required
 * Authorization: Lab technicians, doctors, administrators
 *
 * Request:
 * - Body: { reason: string }
 * - Params: id (result ID)
 *
 * Response:
 * - 200: { success: true, data: LabResult }
 * - 400: Validation error (missing reason)
 * - 401: Unauthorized
 * - 404: Result not found
 * - 500: Server error
 *
 * Rate Limit: 30 requests per minute
 */
async function rejectResultHandler(
  req: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication (Required for protected routes)
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input (Required)
  // ------------------------------------------------------------------------
  try {
    // Extract URL params
    const { id: resultId } = await context.params;

    // Extract and validate request body
    const body = await req.json();
    const validation = RejectResultSchema.safeParse(body);

    if (!validation.success) {
      return new NextResponse(
        validation.error.errors[0]?.message || "Validation error",
        { status: 400 },
      );
    }

    const { reason } = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    const result = await ResultService.rejectResult(
      user.tenantId,
      resultId,
      user.name,
      reason,
    );

    // ------------------------------------------------------------------------
    // Step 4: Side Effects (Socket.IO event emission)
    // ------------------------------------------------------------------------
    SocketEvents.emitLabOrderRejected(user.tenantId, {
      orderId: result.order.id,
      orderNumber: result.order.orderNumber,
      patientName: `${result.order.patient.firstName} ${result.order.patient.lastName}`,
      reason: reason,
    });

    // ------------------------------------------------------------------------
    // Step 5: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 6: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error rejecting result:", error);

    // Handle specific error types
    if (error instanceof Error) {
      // Known error types
      if (error.message.includes("not found")) {
        return new NextResponse(error.message, { status: 404 });
      }

      // Generic error
      return new NextResponse(error.message, { status: 500 });
    }

    // Unknown error
    return new NextResponse("Internal server error", { status: 500 });
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export handler with rate limiting
 * Using userManagement preset (30 req/min) for sensitive operations
 */
export const POST = withRateLimit(
  rejectResultHandler,
  RateLimitPresets.userManagement,
);

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [x] Section 1: Validation schemas defined
// [x] Section 2: Types defined (if needed)
// [x] Section 3: Handler function complete
// [x] Section 4: Exported with rate limiting
// [x] Authentication check present
// [x] Input validation present
// [x] Service layer used (NO raw DB)
// [x] Error handling complete
// [x] JSDoc comments complete
// [x] No business logic in handler
// [x] No raw database queries
