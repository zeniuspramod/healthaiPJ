/**
 * API Route: /api/lab-orders/[id]/save-collection-progress
 *
 * MANDATORY: Follows api-template.ts structure
 */

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  LabOrderService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS
// ============================================================================

/**
 * Sample progress validation schema
 */
const SampleProgressSchema = z.object({
  sampleId: z.string(),
  collected: z.boolean(),
  scannedBarcode: z.string().nullable(),
  fastingStatus: z.enum(["fasted", "not-fasted"]).nullable(),
});

/**
 * Request body validation schema
 */
const SaveProgressSchema = z.object({
  samples: z.array(SampleProgressSchema),
});

// ============================================================================
// SECTION 2: HANDLER FUNCTIONS
// ============================================================================

/**
 * POST /api/lab-orders/[id]/save-collection-progress
 *
 * Description: Save collection progress for a lab order
 *
 * Authentication: Required
 * Authorization: Tenant users only
 *
 * Request:
 * - Params: id (lab order ID)
 * - Body: { samples: Array<{ sampleId, collected, scannedBarcode, fastingStatus }> }
 *
 * Response:
 * - 200: Progress saved successfully
 * - 400: Validation error
 * - 401: Unauthorized
 * - 404: Lab order not found
 * - 500: Internal Server Error
 *
 * Rate Limit: 60 requests/minute
 */
async function saveCollectionProgressHandler(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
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
    const { id: orderId } = await params;
    const body = await req.json();
    const validation = SaveProgressSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Validation error",
          details: validation.error.errors,
        },
        { status: 400 },
      );
    }

    const { samples } = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    await LabOrderService.saveCollectionProgress(
      user.tenantId,
      orderId,
      samples,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(
      { message: "Progress saved successfully" },
      { status: 200 },
    );
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error saving collection progress:", error);

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Lab order not found" },
          { status: 404 },
        );
      }

      return NextResponse.json(
        { error: "Internal Server Error", details: error.message },
        { status: 500 },
      );
    }

    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 3: EXPORT WITH RATE LIMITING
// ============================================================================

export const POST = withRateLimit(
  saveCollectionProgressHandler,
  RateLimitPresets.general,
);
