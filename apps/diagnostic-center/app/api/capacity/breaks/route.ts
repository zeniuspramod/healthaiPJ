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
const createBreaksSchema = z.object({
  startDate: z.string().transform((str) => new Date(str)),
  endDate: z.string().transform((str) => new Date(str)),
  startTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "Start time must be in HH:MM format"),
  endTime: z
    .string()
    .regex(/^\d{2}:\d{2}$/, "End time must be in HH:MM format"),
  serviceTypes: z.array(z.string()).optional(),
  reason: z.string().optional(),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

// No dynamic route params for this endpoint

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * POST /api/capacity/breaks
 *
 * Description: Add break times to capacity blocks
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Body: { startDate, endDate, startTime, endTime, serviceTypes?, reason? }
 * - Query: None
 * - Params: None
 *
 * Response:
 * - 200: Successfully created breaks
 * - 400: Validation error
 * - 401: Unauthorized
 * - 500: Internal server error
 *
 * PWA: Online-only operation
 * Rate Limit: 30 requests/minute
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
    const validation = createBreaksSchema.safeParse(body);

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
    const result = await CapacityService.createBreaks(user.tenantId, data);

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(result, {
      status: 200,
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/capacity/breaks:", error);

    // Handle specific error types
    if (error instanceof Error) {
      return NextResponse.json(
        {
          error: "Failed to create breaks",
          message: error.message,
        },
        { status: 500 },
      );
    }

    // Unknown error
    return NextResponse.json(
      {
        error: "Failed to create breaks",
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
