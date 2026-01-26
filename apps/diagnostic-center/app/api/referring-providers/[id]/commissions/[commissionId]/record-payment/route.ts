import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  CommissionService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS
// ============================================================================

/**
 * Request validation schema
 */
const RecordPaymentSchema = z.object({
  paidAt: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date format (YYYY-MM-DD)"),
  paymentMode: z.enum(["cash", "bank_transfer", "cheque", "upi", "neft_rtgs"]),
  transactionRef: z.string().optional(),
  notes: z.string().optional(),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS
// ============================================================================

/**
 * Route context type
 */
type RouteContext = {
  params: Promise<{
    id: string;
    commissionId: string;
  }>;
};

// ============================================================================
// SECTION 3: HANDLER FUNCTION
// ============================================================================

/**
 * POST /api/referring-providers/[id]/commissions/[commissionId]/record-payment
 *
 * Description: Record commission payment for a referring provider
 *
 * Authentication: Required
 * Authorization: All authenticated users
 *
 * Request:
 * - Params: id (provider ID), commissionId (commission entry ID)
 * - Body: { paidAt, paymentMode, transactionRef?, notes? }
 *
 * Response:
 * - 200: Updated commission entry
 * - 400: Validation error
 * - 401: Unauthorized
 * - 404: Commission not found
 * - 500: Server error
 *
 * PWA: No cache (financial transaction)
 * Rate Limit: 30 requests per minute (userManagement)
 */
async function recordPaymentHandler(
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
    const { commissionId } = await context.params;

    // Extract and validate request body
    const body = await req.json();
    const validation = RecordPaymentSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    const data = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const result = await CommissionService.recordPayment(
      user.tenantId,
      commissionId,
      data,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(result, {
      status: 200,
    });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error(
      "[API] Error in /api/referring-providers/[id]/commissions/[commissionId]/record-payment:",
      error,
    );

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Commission entry not found" },
          { status: 404 },
        );
      }

      if (error.message.includes("payable status")) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      if (
        error.message.includes("future") ||
        error.message.includes("required")
      ) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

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

/**
 * Export handler with rate limiting
 * Using userManagement preset (30 req/min) for financial transactions
 */
export const POST = withRateLimit(
  recordPaymentHandler,
  RateLimitPresets.userManagement,
);
