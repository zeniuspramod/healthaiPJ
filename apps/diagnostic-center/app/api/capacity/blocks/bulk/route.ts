import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  CapacityService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * Request validation schema
 * Define ALL expected request fields here
 */
const bulkCreateSchema = z.object({
  startDate: z.string().transform((str) => new Date(str)),
  endDate: z.string().transform((str) => new Date(str)),
  totalCapacity: z.number().int().min(1).max(100),
  serviceType: z.enum(["both", "lab", "imaging"]),
  startHour: z.number().int().min(0).max(23),
  endHour: z.number().int().min(0).max(23),
  skipHolidays: z.boolean().optional().default(false),
  adjustForStaff: z.boolean().optional().default(false),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

// No dynamic route params for this endpoint

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * POST /api/capacity/blocks/bulk
 *
 * Description: Bulk create capacity blocks for a date range with smart generation
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Body: { startDate, endDate, totalCapacity, serviceType, startHour, endHour, skipHolidays?, adjustForStaff? }
 * - Query: None
 * - Params: None
 *
 * Response:
 * - 201: Successfully created capacity blocks
 * - 400: Validation error or no blocks to create
 * - 401: Unauthorized
 * - 500: Internal server error
 *
 * PWA: Online-only operation
 * Rate Limit: 10 requests/minute
 */
async function postHandler(req: NextRequest): Promise<NextResponse> {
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
    const validation = bulkCreateSchema.safeParse(body);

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
    const result =
      await CapacityService.createCapacityBlocksWithSmartGeneration(
        user.tenantId,
        data,
      );

    // Handle case where no blocks were created
    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: result.error,
          message: result.message,
          daysSkipped: result.daysSkipped,
          skippedDays: result.skippedDays,
        },
        { status: 400 },
      );
    }

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(result, {
      status: 201,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/capacity/blocks/bulk:", error);

    // Handle specific error types
    if (error instanceof Error) {
      // Handle duplicate block errors (check for "already exist" without 's')
      if (error.message.includes("already exist")) {
        return NextResponse.json(
          {
            error: "Duplicate capacity blocks",
            message: error.message,
            details:
              "Some capacity blocks already exist for the selected dates and times. Please check existing blocks or choose different dates.",
          },
          { status: 409 },
        );
      }

      // Handle validation errors
      if (
        error.message.includes("Invalid") ||
        error.message.includes("validation")
      ) {
        return NextResponse.json(
          {
            error: "Validation error",
            message: error.message,
          },
          { status: 400 },
        );
      }

      // Generic error with message
      return NextResponse.json(
        {
          error: "Failed to create capacity blocks",
          message: error.message,
        },
        { status: 500 },
      );
    }

    // Unknown error
    return NextResponse.json(
      {
        error: "Failed to create capacity blocks",
        message: "An unexpected error occurred",
      },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export handler with rate limiting
 */
export const POST = withRateLimit(postHandler, RateLimitPresets.userManagement);
