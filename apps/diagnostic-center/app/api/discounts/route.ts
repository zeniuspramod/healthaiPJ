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
 * Query parameter validation schema for listing discounts
 */
const ListDiscountsQuerySchema = z.object({
  isActive: z
    .enum(["true", "false"])
    .transform((val) => val === "true")
    .optional(),
  type: z
    .enum(["PERCENTAGE", "FLAT", "PACKAGE", "REFERRAL", "SEASONAL"])
    .optional(),
});

/**
 * Request validation schema for creating discounts
 */
const CreateDiscountSchema = z.object({
  name: z.string().min(1, "Discount name is required"),
  code: z
    .string()
    .min(1, "Discount code is required")
    .transform((val) => val.toUpperCase()),
  type: z.enum(["PERCENTAGE", "FLAT", "PACKAGE", "REFERRAL", "SEASONAL"]),
  value: z.number().positive("Value must be positive"),
  minOrderValue: z.number().positive().optional(),
  applicableTests: z.array(z.string()).optional(),
  validFrom: z.string().transform((val) => new Date(val)),
  validTo: z.string().transform((val) => new Date(val)),
  maxUsagePerPatient: z.number().int().positive().optional(),
});

/**
 * Request validation schema for validating discount codes
 */
const ValidateDiscountSchema = z.object({
  code: z.string().min(1, "Discount code is required"),
  orderAmount: z.number().positive("Order amount must be positive"),
  testIds: z.array(z.string()).optional(),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

type ListDiscountsQuery = z.infer<typeof ListDiscountsQuerySchema>;
type CreateDiscountData = z.infer<typeof CreateDiscountSchema>;
type ValidateDiscountData = z.infer<typeof ValidateDiscountSchema>;

// ============================================================================
// SECTION 3: HANDLER FUNCTIONS (Required)
// ============================================================================

/**
 * GET /api/discounts
 *
 * Description: List all discounts with optional filtering
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenant context
 *
 * Request:
 * - Query: isActive (optional), type (optional)
 *
 * Response:
 * - 200: Discount[]
 * - 401: Unauthorized
 * - 500: Server error
 *
 * PWA: Cache for 60 seconds
 * Rate Limit: 60 requests per minute
 */
async function getDiscountsHandler(req: NextRequest): Promise<NextResponse> {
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
    const searchParams = req.nextUrl.searchParams;
    const queryParams = {
      isActive: searchParams.get("isActive") || undefined,
      type: searchParams.get("type") || undefined,
    };

    const validation = ListDiscountsQuerySchema.safeParse(queryParams);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    const filters = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    const discounts = await DiscountService.listDiscounts(
      user.tenantId,
      filters,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(discounts, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error fetching discounts:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to fetch discounts" },
      { status: 500 },
    );
  }
}

/**
 * POST /api/discounts
 *
 * Description: Create a new discount
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenant context
 *
 * Request:
 * - Body: CreateDiscountData (name, code, type, value, dates, etc.)
 *
 * Response:
 * - 201: Created discount
 * - 400: Validation error
 * - 401: Unauthorized
 * - 500: Server error
 *
 * PWA: No cache
 * Rate Limit: 60 requests per minute
 */
async function createDiscountHandler(req: NextRequest): Promise<NextResponse> {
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
    const body = await req.json();

    const validation = CreateDiscountSchema.safeParse(body);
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
    const newDiscount = await DiscountService.createDiscount({
      tenantId: user.tenantId,
      name: data.name,
      code: data.code,
      type: data.type,
      value: data.value,
      minOrderValue: data.minOrderValue,
      applicableTests: data.applicableTests || ["ALL"],
      validFrom: data.validFrom,
      validTo: data.validTo,
      maxUsagePerPatient: data.maxUsagePerPatient,
    });

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(newDiscount, { status: 201 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error creating discount:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to create discount" },
      { status: 500 },
    );
  }
}

/**
 * PUT /api/discounts?action=validate
 *
 * Description: Validate a discount code for an order
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenant context
 *
 * Request:
 * - Query: action=validate
 * - Body: ValidateDiscountData (code, orderAmount, testIds)
 *
 * Response:
 * - 200: Validation result
 * - 400: Validation error or invalid action
 * - 401: Unauthorized
 * - 500: Server error
 *
 * PWA: No cache
 * Rate Limit: 60 requests per minute
 *
 * @deprecated Consider moving to POST /api/discounts/validate
 */
async function validateDiscountHandler(
  req: NextRequest,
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
    const { searchParams } = new URL(req.url);
    const action = searchParams.get("action");

    if (action !== "validate") {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    const body = await req.json();

    const validation = ValidateDiscountSchema.safeParse(body);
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
    const validationResult = await DiscountService.validateDiscount(
      user.tenantId,
      data.code,
      data.orderAmount,
      data.testIds,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(validationResult);
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error validating discount:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to validate discount" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

export const GET = withRateLimit(getDiscountsHandler, RateLimitPresets.general);
export const POST = withRateLimit(
  createDiscountHandler,
  RateLimitPresets.general,
);
export const PUT = withRateLimit(
  validateDiscountHandler,
  RateLimitPresets.general,
);
