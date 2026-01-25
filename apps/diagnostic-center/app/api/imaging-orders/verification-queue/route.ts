/**
 * API Route: GET /api/imaging-orders/verification-queue
 *
 * Get imaging reports awaiting verification
 *
 * Authentication: Required
 * Authorization: Diagnostic center staff
 *
 * Response:
 * - 200: Array of imaging orders in draft status
 * - 401: Unauthorized
 * - 500: Server error
 *
 * PWA: No cache (real-time data)
 * Rate Limit: 60 req/min
 */

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  ImagingOrderService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

/**
 * GET /api/imaging-orders/verification-queue
 *
 * Returns imaging orders with status "draft" awaiting verification
 */
async function getVerificationQueueHandler(
  req: NextRequest,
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
    // Step 2: Call Service Layer
    // ------------------------------------------------------------------------
    const queue = await ImagingOrderService.getVerificationQueue(user.tenantId);

    // ------------------------------------------------------------------------
    // Step 3: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(queue, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 4: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error fetching imaging verification queue:", error);

    return NextResponse.json(
      { error: "Failed to fetch verification queue" },
      { status: 500 },
    );
  }
}

// ============================================================================
// Export with Rate Limiting
// ============================================================================

export const GET = withRateLimit(
  getVerificationQueueHandler,
  RateLimitPresets.general,
);
