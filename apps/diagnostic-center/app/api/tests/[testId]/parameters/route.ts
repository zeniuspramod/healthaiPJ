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
 * Request validation schema for creating a test parameter
 */
const CreateParameterSchema = z.object({
  code: z.string().min(1, "Code is required"),
  name: z.string().min(1, "Name is required"),
  displayOrder: z.number().int().min(0).default(0),
  dataType: z.string().min(1, "Data type is required"),
  unit: z.string().optional().nullable(),
  minValue: z.number().optional().nullable(),
  maxValue: z.number().optional().nullable(),
  decimalPlaces: z.number().int().min(0).default(2),
  allowedValues: z.array(z.string()).optional(),
  groupName: z.string().optional().nullable(),
  isMandatory: z.boolean().default(true),
  isCritical: z.boolean().default(false),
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
  }>;
};

// ============================================================================
// SECTION 3: HANDLER FUNCTIONS
// ============================================================================

/**
 * GET /api/tests/[testId]/parameters
 *
 * Description: Fetch all parameters for a specific lab test
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenant
 *
 * Request:
 * - Body: None
 * - Query: None
 * - Params: testId (lab test ID)
 *
 * Response:
 * - 200: Array of test parameters
 * - 401: Unauthorized (missing or invalid authentication)
 * - 404: Test not found
 * - 500: Internal server error
 *
 * PWA: No caching
 * Rate Limit: 60 requests/minute
 */
async function getParametersHandler(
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
    const { testId } = await context.params;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (NO raw DB queries)
    // ------------------------------------------------------------------------
    const parameters = await TestParameterService.getParametersByTest(
      user.tenantId,
      testId,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(parameters, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/tests/[testId]/parameters:", error);

    // Handle specific error types
    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json({ error: "Test not found" }, { status: 404 });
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
 * POST /api/tests/[testId]/parameters
 *
 * Description: Create a new parameter for a specific lab test
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenant
 *
 * Request:
 * - Body: Parameter data (code, name, dataType, unit, ranges, etc.)
 * - Query: None
 * - Params: testId (lab test ID)
 *
 * Response:
 * - 200: Created parameter
 * - 400: Validation error
 * - 401: Unauthorized (missing or invalid authentication)
 * - 500: Internal server error
 *
 * PWA: No caching
 * Rate Limit: 60 requests/minute
 */
async function createParameterHandler(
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
    const { testId } = await context.params;

    // Extract and validate request body
    const body = await req.json();
    const validation = CreateParameterSchema.safeParse(body);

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
    const parameter = await TestParameterService.createParameter(
      user.tenantId,
      {
        testId,
        code: data.code,
        name: data.name,
        displayOrder: data.displayOrder,
        dataType: data.dataType as "numeric" | "text" | "boolean" | "select",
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
    console.error("[API] Error in /api/tests/[testId]/parameters:", error);

    // Handle specific error types
    if (error instanceof Error) {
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
export const GET = withRateLimit(
  getParametersHandler,
  RateLimitPresets.general,
);

export const POST = withRateLimit(
  createParameterHandler,
  RateLimitPresets.general,
);
