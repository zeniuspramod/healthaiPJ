/**
 * API Route: POST /api/lab-orders/[id]/generate-barcodes-bulk
 *
 * MANDATORY: This route follows the api-template.ts structure exactly
 *
 * Purpose: Generate multiple barcodes at once for all samples in an order
 */

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  SampleConsolidationService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

const GenerateBarcodesBulkSchema = z.object({
  orderId: z.string(),
  count: z.number().min(1).max(99),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * POST /api/lab-orders/:id/generate-barcodes-bulk
 *
 * Description: Generate multiple barcodes at once for all samples in an order
 *
 * Authentication: Required
 * Authorization: Lab technicians only (tenant users)
 *
 * Request:
 * - Params: id (lab order ID)
 * - Body: { orderId: string, count: number }
 *
 * Response:
 * - 200: Barcodes generated successfully - returns array of barcodes
 * - 400: Validation error
 * - 401: Unauthorized
 * - 500: Server error
 *
 * Rate Limit: General (60 req/min)
 */
async function generateBarcodesBulkHandler(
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

  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input
  // ------------------------------------------------------------------------
  try {
    const { id: orderId } = await context.params;
    const body = await req.json();
    const validation = GenerateBarcodesBulkSchema.safeParse(body);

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

    const { orderId: bodyOrderId, count } = validation.data;

    // Verify orderId from URL matches orderId from body
    if (orderId !== bodyOrderId) {
      return NextResponse.json(
        { error: "Order ID mismatch between URL and request body" },
        { status: 400 },
      );
    }

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------

    // Generate multiple barcodes at once
    const barcodes = await SampleConsolidationService.generateBarcodes(
      user.tenantId,
      orderId,
      count,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(
      {
        success: true,
        barcodes,
        count: barcodes.length,
        orderId,
        message: `Generated ${barcodes.length} barcodes successfully`,
      },
      { status: 200 },
    );
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error(
      `[API] Error in POST /api/lab-orders/:id/generate-barcodes-bulk:`,
      error,
    );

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
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

export const POST = withRateLimit(
  generateBarcodesBulkHandler,
  RateLimitPresets.general,
);
