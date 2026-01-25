/**
 * API Route: POST /api/results/entry
 *
 * MANDATORY: Follows api-template.ts structure
 *
 * Description: Enter lab results for an order
 *
 * Authentication: Required
 * Authorization: Lab technicians and authorized staff
 *
 * Request:
 * - Body: { labOrderId: string, results: Array<ResultItem> }
 *
 * Response:
 * - 200: { success: true, message: 'Results entered successfully' }
 * - 400: Validation error
 * - 401: Unauthorized
 * - 404: Order not found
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
 * Result item validation schema
 */
const ResultItemSchema = z.object({
  testId: z.string().optional(),
  parameterId: z.string().nullable().optional(),
  testName: z.string().min(1, "Test name is required"),
  parameter: z.string().optional(), // Optional - defaults to testName if not provided
  value: z.string().min(1, "Value is required"),
  unit: z.string().optional(),
  referenceRange: z.string().optional(),
  flag: z.string().optional(),
  isCritical: z.boolean().optional(),
});

/**
 * Request validation schema
 */
const RequestSchema = z.object({
  labOrderId: z.string().min(1, "Lab Order ID is required"),
  results: z.array(ResultItemSchema).min(1, "At least one result is required"),
});

// ============================================================================
// SECTION 2: HANDLER FUNCTION (Required)
// ============================================================================

async function enterResultsHandler(req: NextRequest) {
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
    const body = await req.json();
    const validation = RequestSchema.safeParse(body);

    if (!validation.success) {
      return new NextResponse(
        validation.error.errors[0]?.message || "Validation error",
        { status: 400 },
      );
    }

    const { labOrderId, results } = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    const result = await ResultService.enterResults(user.tenantId, {
      labOrderId,
      results,
      enteredBy: user.name, // Pass logged-in user's name
    });

    // ------------------------------------------------------------------------
    // Step 4: Emit Socket.IO Event (Side Effect)
    // ------------------------------------------------------------------------
    const { SocketEvents } = await import("@/lib/socket/socket-events");
    SocketEvents.emitLabOrderResultsEntered(user.tenantId, {
      orderId: result.order.id,
      orderNumber: result.order.orderNumber,
      patientName: `${result.patient.firstName} ${result.patient.lastName}`,
    });

    // ------------------------------------------------------------------------
    // Step 5: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json({
      success: true,
      message: "Results entered successfully",
    });
  } catch (error: any) {
    // ------------------------------------------------------------------------
    // Step 6: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("Error entering results:", error);

    // Handle specific error types
    if (error.message.includes("not found")) {
      return new NextResponse("Order not found", { status: 404 });
    }

    return new NextResponse(error.message, { status: 500 });
  }
}

// ============================================================================
// SECTION 3: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export handler with rate limiting
 * Rate limit: 60 requests/minute (general preset)
 */
export const POST = withRateLimit(
  enterResultsHandler,
  RateLimitPresets.general,
);

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [x] Section 1: Validation schemas defined
// [x] Section 2: Handler function complete
// [x] Section 3: Exported with rate limiting
// [x] Authentication check present
// [x] Input validation present
// [x] Service layer used (NO raw DB)
// [x] Error handling complete
// [x] JSDoc comments complete
// [x] No business logic in handler
// [x] No raw database queries
// [x] API contract unchanged (same request/response format)
// [x] Error messages unchanged
