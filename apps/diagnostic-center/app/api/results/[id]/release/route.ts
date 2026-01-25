/**
 * API Route: POST /api/results/[id]/release
 *
 * MANDATORY: Follows api-template.ts structure
 *
 * Description: Release a verified lab result to patient
 *
 * Authentication: Required
 * Authorization: Lab staff and authorized users
 *
 * Request:
 * - Params: { id: string } - Result ID
 * - Body: { deliveryMode?: string } - Optional delivery mode (whatsapp, sms, email, portal)
 *
 * Response:
 * - 200: { success: true, message: 'Report released successfully' }
 * - 400: Validation error or invalid status
 * - 401: Unauthorized
 * - 404: Report not found
 * - 500: Server error
 *
 * Rate Limit: 60 requests/minute (general)
 */

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  ResultService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * Request validation schema
 */
const ReleaseResultSchema = z.object({
  deliveryMode: z
    .string()
    .optional()
    .default("portal")
    .refine(
      (val) => ["whatsapp", "sms", "email", "portal"].includes(val),
      "Invalid delivery mode",
    ),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Route context type (for dynamic routes)
 */
type RouteContext = {
  params: Promise<{ id: string }>;
};

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

async function releaseResultHandler(req: NextRequest, context: RouteContext) {
  // ------------------------------------------------------------------------
  // Step 1: Authentication (Required)
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    // ------------------------------------------------------------------------
    // Step 2: Extract and Validate Input (Required)
    // ------------------------------------------------------------------------
    const { id } = await context.params;
    const tenantId = user.tenantId;

    const body = await req.json().catch(() => ({}));
    const validation = ReleaseResultSchema.safeParse(body);

    if (!validation.success) {
      return new NextResponse(
        validation.error.errors[0]?.message || "Validation error",
        { status: 400 },
      );
    }

    const { deliveryMode } = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    const result = await ResultService.releaseResult(
      tenantId,
      id,
      deliveryMode,
    );

    // ------------------------------------------------------------------------
    // Step 4: Emit Socket.IO Events (Side Effects)
    // ------------------------------------------------------------------------
    const { SocketEvents } = await import("@/lib/socket/socket-events");
    SocketEvents.emitLabResultReleased(tenantId, {
      reportId: id,
      reportNumber: result.reportNumber,
      orderId: result.orderId,
      orderNumber: result.order.orderNumber,
      patientName: `${result.order.patient.firstName} ${result.order.patient.lastName}`,
    });

    // Trigger queue refresh to remove completed item
    const { emitQueueUpdate } = await import("@/lib/socket-server");
    emitQueueUpdate(tenantId, { type: "lab" });

    // ------------------------------------------------------------------------
    // Step 5: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json({
      success: true,
      message: "Report released successfully",
    });
  } catch (error: any) {
    // ------------------------------------------------------------------------
    // Step 6: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("Error releasing report:", error);

    // Handle specific error types
    if (error.message.includes("not found")) {
      return new NextResponse(error.message, { status: 404 });
    }

    if (error.message.includes("cannot be released")) {
      return new NextResponse(error.message, { status: 400 });
    }

    return new NextResponse(error.message, { status: 500 });
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export handler with rate limiting
 * Rate limit: 60 requests/minute (general preset)
 */
export const POST = withRateLimit(
  releaseResultHandler,
  RateLimitPresets.general,
);

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [x] Section 1: Validation schemas defined
// [x] Section 2: Types defined
// [x] Section 3: Handler function complete
// [x] Section 4: Exported with rate limiting
// [x] Authentication check present
// [x] Input validation present
// [x] Service layer used (NO raw DB)
// [x] Error handling complete
// [x] JSDoc comments complete
// [x] No business logic in handler
// [x] No raw database queries
// [x] API contract unchanged
