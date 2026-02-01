/**
 * API Route Template
 *
 * MANDATORY: All API routes MUST follow this exact structure
 */

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  ResultService,
  ImagingOrderService,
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
const ResendReportSchema = z.object({
  deliveryModes: z
    .array(z.enum(["whatsapp", "sms", "email"]))
    .min(1, "At least one delivery mode required"),
  type: z.enum(["lab", "imaging"]),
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
 * POST /api/reports/[id]/resend
 *
 * Description: Resend a released report via selected delivery modes
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Params: { id: string } - Report ID
 * - Body: { deliveryModes: string[], type: 'lab' | 'imaging' }
 *
 * Response:
 * - 200: { success: true, message: string, sentVia: string[] }
 * - 400: Validation error or invalid status
 * - 401: Unauthorized
 * - 404: Report not found
 * - 500: Server error
 *
 * Rate Limit: 60 requests/minute
 */
async function resendReportHandler(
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

    // Extract and validate request body
    const body = await req.json();
    const validation = ResendReportSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    const { deliveryModes, type } = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------

    let result;
    let sentVia: string[] = [];

    if (type === "lab") {
      // Resend lab result
      result = await ResultService.resendResult(
        user.tenantId,
        id,
        deliveryModes,
      );
      sentVia = deliveryModes;
    } else {
      // Resend imaging report
      result = await ImagingOrderService.resendImagingReport(
        user.tenantId,
        id,
        deliveryModes,
      );
      sentVia = deliveryModes;
    }

    // ------------------------------------------------------------------------
    // Step 4: Emit Socket.IO Events (Side Effects)
    // ------------------------------------------------------------------------
    const { SocketEvents } = await import("@/lib/socket/socket-events");

    if (type === "lab") {
      SocketEvents.emitLabResultReleased(user.tenantId, {
        reportId: id,
        reportNumber: result.reportNumber,
        orderId: result.orderId,
        orderNumber: result.order?.orderNumber,
        patientName: `${result.order?.patient?.firstName} ${result.order?.patient?.lastName}`,
      });
    } else {
      // Use existing imaging order created event for resend notification
      SocketEvents.emitImagingOrderCreated(user.tenantId, {
        orderId: id,
        orderNumber: result.orderNumber,
        patientName: `${result.patient?.firstName} ${result.patient?.lastName}`,
        queueToken: result.queueToken || "",
      });
    }

    // ------------------------------------------------------------------------
    // Step 5: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(
      {
        success: true,
        message: `Report resent successfully via ${sentVia.join(", ")}`,
        sentVia,
      },
      { status: 200 },
    );
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 6: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/reports/[id]/resend:", error);

    // Handle specific error types
    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Report not found" },
          { status: 404 },
        );
      }

      if (error.message.includes("not released")) {
        return NextResponse.json(
          { error: "Report must be released before resending" },
          { status: 400 },
        );
      }

      if (error.message.includes("contact information")) {
        return NextResponse.json(
          {
            error:
              "Patient contact information missing for selected delivery modes",
          },
          { status: 400 },
        );
      }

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
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export handler with rate limiting
 */
export const POST = withRateLimit(
  resendReportHandler,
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
