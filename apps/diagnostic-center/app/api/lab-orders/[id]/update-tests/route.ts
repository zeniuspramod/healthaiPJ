import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  LabOrderService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * Test item validation schema
 */
const TestItemSchema = z.object({
  testId: z.string().min(1, "Test ID is required"),
  name: z.string().min(1, "Test name is required"),
  price: z.number().min(0, "Price must be non-negative"),
});

/**
 * Request validation schema
 */
const UpdateTestsRequestSchema = z.object({
  tests: z.array(TestItemSchema).min(1, "At least one test is required"),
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
 * PATCH /api/lab-orders/[id]/update-tests
 *
 * Description: Updates the tests associated with a lab order
 *
 * Authentication: Required
 * Authorization: Tenant users with access to the lab order
 *
 * Request:
 * - Body: { tests: Array<{ testId: string, name: string, price: number }> }
 * - Params: id (lab order ID)
 *
 * Response:
 * - 200: Updated lab order with items
 * - 400: Validation error (invalid tests data)
 * - 401: Unauthorized (no user or tenantId)
 * - 404: Lab order not found
 * - 500: Server error
 *
 * PWA: No caching (mutation endpoint)
 * Rate Limit: 30 requests per minute (user management preset)
 */
async function updateLabOrderTestsHandler(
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
    const validation = UpdateTestsRequestSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid tests data", details: validation.error.errors },
        { status: 400 },
      );
    }

    const { tests } = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    const updatedOrder = await LabOrderService.updateLabOrderTests(
      user.tenantId,
      id,
      tests,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(updatedOrder, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error updating lab order tests:", error);

    // Handle specific error types
    if (error instanceof Error) {
      // Lab order not found
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Lab order not found" },
          { status: 404 },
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
 * Using userManagement preset (30 req/min) for mutation operations
 */
export const PATCH = withRateLimit(
  updateLabOrderTestsHandler,
  RateLimitPresets.userManagement,
);
