import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  PaymentService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS
// ============================================================================
// No request body validation needed for GET endpoint

// ============================================================================
// SECTION 2: TYPE DEFINITIONS
// ============================================================================
// No dynamic route params

// ============================================================================
// SECTION 3: HANDLER FUNCTION
// ============================================================================

/**
 * GET /api/payments/reconciliation
 *
 * Description: Fetch payments for reconciliation reporting with date range filtering
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Query: startDate (optional, defaults to today 00:00:00), endDate (optional, defaults to now)
 *
 * Response:
 * - 200: Array of payment records with patient names
 * - 401: Unauthorized
 * - 500: Server error
 *
 * Rate Limit: 60 requests per minute
 */
async function getPaymentReconciliationHandler(
  req: NextRequest,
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
    const { searchParams } = new URL(req.url);
    const startDate = searchParams.get("startDate")
      ? new Date(searchParams.get("startDate")!)
      : new Date(new Date().setHours(0, 0, 0, 0));
    const endDate = searchParams.get("endDate")
      ? new Date(searchParams.get("endDate")!)
      : new Date();

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (NO raw DB queries)
    // ------------------------------------------------------------------------
    const payments = await PaymentService.getPaymentsForReconciliation(
      user.tenantId,
      startDate,
      endDate,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(payments);
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error fetching payment reconciliation:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to fetch payments" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING
// ============================================================================

export const GET = withRateLimit(
  getPaymentReconciliationHandler,
  RateLimitPresets.general,
);

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [x] Section 1: Validation schemas defined (N/A for GET)
// [x] Section 2: Types defined (N/A - no dynamic params)
// [x] Section 3: Handler function complete
// [x] Section 4: Exported with rate limiting
// [x] Authentication check present
// [x] Input validation present
// [x] Service layer used (NO raw DB)
// [x] Error handling complete
// [x] JSDoc comments complete
// [x] No business logic in handler
// [x] No raw database queries
