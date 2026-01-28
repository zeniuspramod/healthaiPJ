import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  TestParameterService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS
// ============================================================================

/**
 * Request validation schema for updating a reference range
 */
const UpdateReferenceRangeSchema = z.object({
  gender: z.string().optional().nullable(),
  ageMin: z.number().int().min(0).optional().nullable(),
  ageMax: z.number().int().min(0).optional().nullable(),
  minValue: z.number().optional().nullable(),
  maxValue: z.number().optional().nullable(),
  textValue: z.string().optional().nullable(),
  interpretation: z.string().optional().nullable(),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS
// ============================================================================

/**
 * Route context type for dynamic routes
 */
type RouteContext = {
  params: Promise<{
    testId: string;
    id: string;
    rangeId: string;
  }>;
};

// ============================================================================
// SECTION 3: HANDLER FUNCTIONS
// ============================================================================

/**
 * PATCH /api/tests/[testId]/parameters/[id]/ranges/[rangeId]
 *
 * Description: Update an existing reference range
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenant
 *
 * Request:
 * - Body: Partial reference range data to update
 * - Query: None
 * - Params: testId (lab test ID), id (parameter ID), rangeId (range ID)
 *
 * Response:
 * - 200: Updated reference range
 * - 400: Validation error
 * - 401: Unauthorized (missing or invalid authentication)
 * - 404: Reference range not found
 * - 500: Internal server error
 *
 * PWA: No caching
 * Rate Limit: 60 requests/minute
 */
async function updateReferenceRangeHandler(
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
    // Extract URL params
    const { rangeId } = await context.params;

    // Extract and validate request body
    const body = await req.json();
    const validation = UpdateReferenceRangeSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    const data = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (NO raw DB queries)
    // ------------------------------------------------------------------------
    const range = await TestParameterService.updateReferenceRange(
      rangeId,
      user.tenantId,
      {
        gender: data.gender as "male" | "female" | null | undefined,
        ageMin: data.ageMin ?? undefined,
        ageMax: data.ageMax ?? undefined,
        minValue: data.minValue ?? undefined,
        maxValue: data.maxValue ?? undefined,
        textValue: data.textValue ?? undefined,
        interpretation: data.interpretation ?? undefined,
      },
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(range, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error(
      "[API] Error in /api/tests/[testId]/parameters/[id]/ranges/[rangeId]:",
      error,
    );

    // Handle specific error types
    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Reference range not found" },
          { status: 404 },
        );
      }

      return NextResponse.json(
        { error: "Internal Server Error", details: error.message },
        { status: 500 },
      );
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/tests/[testId]/parameters/[id]/ranges/[rangeId]
 *
 * Description: Delete a reference range
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenant
 *
 * Request:
 * - Body: None
 * - Query: None
 * - Params: testId (lab test ID), id (parameter ID), rangeId (range ID)
 *
 * Response:
 * - 200: Success confirmation
 * - 401: Unauthorized (missing or invalid authentication)
 * - 404: Reference range not found
 * - 500: Internal server error
 *
 * PWA: No caching
 * Rate Limit: 60 requests/minute
 */
async function deleteReferenceRangeHandler(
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
    // Extract URL params
    const { rangeId } = await context.params;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (NO raw DB queries)
    // ------------------------------------------------------------------------
    await TestParameterService.deleteReferenceRange(rangeId, user.tenantId);

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error(
      "[API] Error in /api/tests/[testId]/parameters/[id]/ranges/[rangeId]:",
      error,
    );

    // Handle specific error types
    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Reference range not found" },
          { status: 404 },
        );
      }

      return NextResponse.json(
        { error: "Internal Server Error", details: error.message },
        { status: 500 },
      );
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
 * Export handlers with rate limiting
 * Using general preset: 60 requests/minute
 */
export const PATCH = withRateLimit(
  updateReferenceRangeHandler,
  RateLimitPresets.general,
);

export const DELETE = withRateLimit(
  deleteReferenceRangeHandler,
  RateLimitPresets.general,
);
