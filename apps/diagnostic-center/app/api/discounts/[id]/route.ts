import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  DiscountService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * Request validation schema for updating discounts
 */
const UpdateDiscountSchema = z.object({
  name: z.string().min(1).optional(),
  type: z
    .enum(["PERCENTAGE", "FLAT", "PACKAGE", "REFERRAL", "SEASONAL"])
    .optional(),
  value: z.number().positive().optional(),
  minOrderValue: z.number().positive().optional(),
  applicableTests: z.array(z.string()).optional(),
  validFrom: z
    .string()
    .transform((val) => new Date(val))
    .optional(),
  validTo: z
    .string()
    .transform((val) => new Date(val))
    .optional(),
  isActive: z.boolean().optional(),
  maxUsagePerPatient: z.number().int().positive().optional(),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

type RouteContext = {
  params: Promise<{ id: string }>;
};

type UpdateDiscountData = z.infer<typeof UpdateDiscountSchema>;

// ============================================================================
// SECTION 3: HANDLER FUNCTIONS (Required)
// ============================================================================

/**
 * PUT /api/discounts/[id]
 *
 * Description: Update an existing discount
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenant context
 *
 * Request:
 * - Params: id (discount ID)
 * - Body: UpdateDiscountData (partial discount fields)
 *
 * Response:
 * - 200: Updated discount
 * - 400: Validation error
 * - 401: Unauthorized
 * - 404: Discount not found
 * - 500: Server error
 *
 * PWA: No cache
 * Rate Limit: 60 requests per minute
 */
async function updateDiscountHandler(
  req: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication (Required for protected routes)
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input (Required)
  // ------------------------------------------------------------------------
  try {
    const { id } = await context.params;

    const body = await req.json();

    const validation = UpdateDiscountSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    const data = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    const updatedDiscount = await DiscountService.updateDiscount(
      user.tenantId,
      id,
      data,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(updatedDiscount);
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error updating discount:", error);

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Discount not found" },
          { status: 404 },
        );
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to update discount" },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/discounts/[id]
 *
 * Description: Deactivate a discount (soft delete)
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenant context
 *
 * Request:
 * - Params: id (discount ID)
 *
 * Response:
 * - 200: { success: true }
 * - 401: Unauthorized
 * - 404: Discount not found
 * - 500: Server error
 *
 * PWA: No cache
 * Rate Limit: 60 requests per minute
 */
async function deleteDiscountHandler(
  _req: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication (Required for protected routes)
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input (Required)
  // ------------------------------------------------------------------------
  try {
    const { id } = await context.params;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    await DiscountService.deactivateDiscount(user.tenantId, id);

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json({ success: true });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error deleting discount:", error);

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Discount not found" },
          { status: 404 },
        );
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to delete discount" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

export const PUT = withRateLimit(
  updateDiscountHandler,
  RateLimitPresets.general,
);
export const DELETE = withRateLimit(
  deleteDiscountHandler,
  RateLimitPresets.general,
);
