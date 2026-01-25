import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  LabOrderService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Not needed for this GET endpoint)
// ============================================================================

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Not needed - no dynamic route params)
// ============================================================================

// ============================================================================
// SECTION 3: HANDLER FUNCTION
// ============================================================================

/**
 * GET /api/lab-orders
 *
 * Description: Retrieve lab orders with optional filtering
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Query: status (comma-separated), search (string), date (YYYY-MM-DD)
 *
 * Response:
 * - 200: Array of lab orders with patient, items, results, and samples
 * - 401: Unauthorized
 * - 500: Server error
 *
 * Rate Limit: 60 requests per minute
 */
async function getLabOrdersHandler(req: NextRequest): Promise<NextResponse> {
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
    const { searchParams } = new URL(req.url);
    const statusParam = searchParams.get("status");
    const search = searchParams.get("search");
    const date = searchParams.get("date");

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (NO raw DB queries)
    // ------------------------------------------------------------------------
    const orders = await LabOrderService.getLabOrders(user.tenantId, {
      status: statusParam || undefined,
      search: search || undefined,
      date: date || undefined,
    });

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(orders, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/lab-orders:", error);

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
// SECTION 4: EXPORT WITH RATE LIMITING
// ============================================================================

export const GET = withRateLimit(getLabOrdersHandler, RateLimitPresets.general);
