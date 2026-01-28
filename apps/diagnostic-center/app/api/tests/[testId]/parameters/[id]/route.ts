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
 * Request validation schema for updating a test parameter
 */
const UpdateParameterSchema = z.object({
  name: z.string().min(1).optional(),
  displayOrder: z.number().int().min(0).optional(),
  unit: z.string().optional().nullable(),
  minValue: z.number().optional().nullable(),
  maxValue: z.number().optional().nullable(),
  decimalPlaces: z.number().int().min(0).optional(),
  allowedValues: z.array(z.string()).optional(),
  groupName: z.string().optional().nullable(),
  isMandatory: z.boolean().optional(),
  isCritical: z.boolean().optional(),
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
  }>;
};

// ============================================================================
// SECTION 3: HANDLER FUNCTIONS
// ============================================================================

/**
 * PATCH /api/tests/[testId]/parameters/[id]
 *
 * Description: Update an existing test parameter
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenant
 *
 * Request:
 * - Body: Partial parameter data to update
 * - Query: None
 * - Params: testId (lab test ID), id (parameter ID)
 *
 * Response:
 * - 200: Updated parameter
 * - 400: Validation error
 * - 401: Unauthorized (missing or invalid authentication)
 * - 404: Parameter not found
 * - 500: Internal server error
 *
 * PWA: No caching
 * Rate Limit: 60 requests/minute
 */
async function updateParameterHandler(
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
    const { id } = await context.params;

    // Extract and validate request body
    const body = await req.json();
    const validation = UpdateParameterSchema.safeParse(body);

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
    const parameter = await TestParameterService.updateParameter(
      id,
      user.tenantId,
      {
        name: data.name,
        displayOrder: data.displayOrder,
        unit: data.unit ?? undefined,
        minValue: data.minValue ?? undefined,
        maxValue: data.maxValue ?? undefined,
        decimalPlaces: data.decimalPlaces,
        allowedValues: data.allowedValues ?? undefined,
        groupName: data.groupName ?? undefined,
        isMandatory: data.isMandatory,
        isCritical: data.isCritical,
      },
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(parameter, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/tests/[testId]/parameters/[id]:", error);

    // Handle specific error types
    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Parameter not found" },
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
 * DELETE /api/tests/[testId]/parameters/[id]
 *
 * Description: Delete a test parameter
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenant
 *
 * Request:
 * - Body: None
 * - Query: None
 * - Params: testId (lab test ID), id (parameter ID)
 *
 * Response:
 * - 200: Success confirmation
 * - 401: Unauthorized (missing or invalid authentication)
 * - 404: Parameter not found
 * - 500: Internal server error
 *
 * PWA: No caching
 * Rate Limit: 60 requests/minute
 */
async function deleteParameterHandler(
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
    const { id } = await context.params;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (NO raw DB queries)
    // ------------------------------------------------------------------------
    await TestParameterService.deleteParameter(id, user.tenantId);

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/tests/[testId]/parameters/[id]:", error);

    // Handle specific error types
    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Parameter not found" },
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
  updateParameterHandler,
  RateLimitPresets.general,
);

export const DELETE = withRateLimit(
  deleteParameterHandler,
  RateLimitPresets.general,
);
