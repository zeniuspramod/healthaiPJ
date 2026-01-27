import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  DiagnosticPatientService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { UpdatePatientSchema } from "@/lib/validation/patient-validation";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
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
// SECTION 2: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * GET /api/patients/[id]
 *
 * Description: Get a single patient by ID with related data
 *
 * Authentication: Required
 * Authorization: Tenant-isolated (user must belong to same tenant as patient)
 *
 * Request:
 * - Params: id (patient ID)
 *
 * Response:
 * - 200: Patient object with related appointments, lab orders, lab results, imaging orders, and consultations
 * - 401: Unauthorized (no session)
 * - 404: Patient not found
 * - 500: Internal server error
 *
 * Rate Limit: General (60 req/min)
 */
async function getPatientByIdHandler(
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
    // Extract URL params (if dynamic route)
    const { id } = await context.params;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    const result = await DiagnosticPatientService.getPatientById(
      user.tenantId,
      id,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(result, {
      status: 200,
    });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error(`[API] Error in /api/patients/[id]:`, error);

    // Handle specific error types
    if (error instanceof Error) {
      // Known error types
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Patient not found" },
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
// SECTION 3: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export GET handler with rate limiting
 * Using general rate limit preset (60 requests per minute)
 */
export const GET = withRateLimit(
  getPatientByIdHandler,
  RateLimitPresets.general,
);

// ============================================================================
// SECTION 4: PUT HANDLER FUNCTION (Required)
// ============================================================================

/**
 * PUT /api/patients/[id]
 *
 * Description: Update patient details
 *
 * Authentication: Required
 * Authorization: Tenant-isolated (user must belong to same tenant as patient)
 *
 * Request:
 * - Params: id (patient ID)
 * - Body: Patient update data (all fields optional)
 *
 * Response:
 * - 200: { success: true, id: string }
 * - 400: Validation error
 * - 401: Unauthorized (no session)
 * - 404: Patient not found
 * - 500: Internal server error
 *
 * Rate Limit: User Management (30 req/min)
 */
async function updatePatientHandler(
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
    const validation = UpdatePatientSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Validation error",
          details: validation.error.errors,
          message: validation.error.errors
            .map((e) => `${e.path.join(".")}: ${e.message}`)
            .join(", "),
        },
        { status: 400 },
      );
    }

    const data = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    // Convert empty string email to undefined (service expects string | undefined, not null)
    const updateData: any = { ...data };
    if (updateData.email === null || updateData.email === "") {
      updateData.email = undefined;
    }

    const result = await DiagnosticPatientService.updatePatient(
      user.tenantId,
      id,
      updateData,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json({ success: true, ...result }, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error(`[API] Error in PUT /api/patients/[id]:`, error);

    // Handle specific error types
    if (error instanceof Error) {
      // Known error types
      if (
        error.message.includes("not found") ||
        error.message.includes("access denied")
      ) {
        return NextResponse.json({ error: error.message }, { status: 404 });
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
// SECTION 5: EXPORT PUT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export PUT handler with rate limiting
 * Using userManagement preset (30 req/min) for update operations
 */
export const PUT = withRateLimit(
  updatePatientHandler,
  RateLimitPresets.userManagement,
);
