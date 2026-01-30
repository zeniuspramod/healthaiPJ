/**
 * API Route: POST /api/lab-orders/[id]/generate-barcode
 *
 * MANDATORY: This route follows the api-template.ts structure exactly
 *
 * Purpose: Generate barcode on-demand for a specific sample (hybrid approach)
 *
 * Requirements Covered:
 * - Requirement 3: Multiple Barcode Generation
 */

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  SampleConsolidationService,
  withRateLimit,
  RateLimitPresets,
  GenerateBarcodeSchema,
} from "@healthai/services";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

// Validation schemas are imported from @healthai/services
// - GenerateBarcodeSchema: Validates the request body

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
 * POST /api/lab-orders/:id/generate-barcode
 *
 * Description: Generate a unique barcode for a sample on-demand (hybrid approach)
 *
 * Authentication: Required
 * Authorization: Lab technicians only (tenant users)
 *
 * Request:
 * - Params: id (lab order ID)
 * - Body: {
 *     orderId: string
 *     sampleId: string
 *   }
 *
 * Response:
 * - 200: Barcode generated successfully - returns barcode string
 * - 400: Validation error - invalid request body
 * - 401: Unauthorized - user not authenticated
 * - 500: Server error
 *
 * Rate Limit: General (60 req/min)
 */
async function generateBarcodeHandler(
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
    const validation = GenerateBarcodeSchema.safeParse(body);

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

    const { orderId: bodyOrderId, sampleId } = validation.data;

    // Verify orderId from URL matches orderId from body
    if (orderId !== bodyOrderId) {
      return NextResponse.json(
        { error: "Order ID mismatch between URL and request body" },
        { status: 400 },
      );
    }

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------

    // Generate a single barcode for this sample
    const barcodes = await SampleConsolidationService.generateBarcodes(
      user.tenantId,
      orderId,
      1, // Generate only 1 barcode
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(
      {
        success: true,
        barcode: barcodes[0],
        sampleId,
        orderId,
        message: `Barcode generated successfully for sample ${sampleId}`,
      },
      { status: 200 },
    );
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error(
      `[API] Error in POST /api/lab-orders/:id/generate-barcode:`,
      error,
    );

    // Handle specific error types
    if (error instanceof Error) {
      // Barcode count validation error
      if (error.message.includes("Barcode count")) {
        return NextResponse.json({ error: error.message }, { status: 400 });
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
  generateBarcodeHandler,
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
