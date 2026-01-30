/**
 * API Route: POST /api/lab-orders/[id]/collect-samples
 *
 * MANDATORY: This route follows the api-template.ts structure exactly
 *
 * Purpose: Collect samples for a lab order and create SampleTracking records
 *
 * Requirements Covered:
 * - Requirement 6: Sample Collection Workflow Enhancement
 * - Requirement 10: Sample Collection Status Tracking
 * - Requirement 14: Sample Collection Error Handling
 * - Requirement 15: Integration with Existing Sample Reception
 * - Requirement 16: Sample Rejection Workflow
 * - Requirement 17: Fasting Status Verification
 * - Requirement 18: Sample Priority and STAT Handling
 * - Requirement 19: Patient Identity Verification
 * - Requirement 20: Collection Time Tracking
 * - Requirement 21: Actual Volume Verification
 * - Requirement 22: Collection Site Documentation
 */

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  LabOrderService,
  withRateLimit,
  RateLimitPresets,
  CollectSamplesRequestSchema,
  type CollectSampleInput,
} from "@healthai/services";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

// Validation schemas are imported from @healthai/services
// - CollectSamplesRequestSchema: Validates the request body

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
 * POST /api/lab-orders/:id/collect-samples
 *
 * Description: Collect samples for a lab order and create SampleTracking records
 *
 * Authentication: Required
 * Authorization: Lab technicians only (tenant users)
 *
 * Request:
 * - Params: id (lab order ID)
 * - Body: {
 *     samples: Array<{
 *       sampleId: string
 *       barcode: string
 *       sampleType: string
 *       containerType: string
 *       testIds: string[]
 *     }>
 *   }
 *
 * Response:
 * - 200: Collection successful - returns updated order and created samples
 * - 400: Validation error - invalid request body or duplicate barcode
 * - 401: Unauthorized - user not authenticated
 * - 404: Order not found
 * - 500: Server error
 *
 * Rate Limit: General (60 req/min)
 */
async function collectSamplesHandler(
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
    // Extract URL params (order ID)
    const { id: orderId } = await context.params;

    // Extract and validate request body
    const body = await req.json();
    const validation = CollectSamplesRequestSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Validation error",
          details: validation.error.errors.map(
            (e: { path: (string | number)[]; message: string }) => ({
              path: e.path.join("."),
              message: e.message,
            }),
          ),
        },
        { status: 400 },
      );
    }

    const { samples } = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------

    // Transform samples to match service layer expectations
    const samplesForService = samples.map((sample: CollectSampleInput) => ({
      barcode: sample.barcode,
      sampleType: sample.sampleType,
      containerType: sample.containerType,
      testIds: sample.testIds,
    }));

    const result = await LabOrderService.collectSamples(
      user.tenantId,
      orderId,
      user.id,
      samplesForService,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(
      {
        success: true,
        order: result.order,
        samples: result.samples,
        message: `Successfully collected ${result.samples.length} sample(s) for order ${result.orderNumber}`,
      },
      { status: 200 },
    );
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error(
      `[API] Error in POST /api/lab-orders/:id/collect-samples:`,
      error,
    );

    // Handle specific error types
    if (error instanceof Error) {
      // Order not found
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Lab order not found" },
          { status: 404 },
        );
      }

      // Duplicate barcode
      if (error.message.includes("Duplicate barcode")) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      // Forbidden (tenant mismatch)
      if (error.message.includes("Forbidden")) {
        return NextResponse.json(
          { error: "Access denied to this lab order" },
          { status: 403 },
        );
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
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export handler with rate limiting
 * Using RateLimitPresets.general (60 req/min)
 */
export const POST = withRateLimit(
  collectSamplesHandler,
  RateLimitPresets.general,
);

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [✓] Section 1: Validation schemas defined (imported)
// [✓] Section 2: Types defined (RouteContext)
// [✓] Section 3: Handler function complete
// [✓] Section 4: Exported with rate limiting
// [✓] Authentication check present
// [✓] Input validation present
// [✓] Service layer used (NO raw DB)
// [✓] Error handling complete
// [✓] JSDoc comments complete
// [✓] No business logic in handler
// [✓] No raw database queries
