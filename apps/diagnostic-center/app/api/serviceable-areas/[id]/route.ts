import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  withRateLimit,
  RateLimitPresets,
  DiagnosticServiceableAreaService,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS
// ============================================================================

/**
 * Request validation schema for updating serviceable area
 */
const UpdateServiceableAreaSchema = z.object({
  areaName: z.string().min(1, "Area name is required").optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  homeCollectionFee: z.number().positive().optional(),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS
// ============================================================================

/**
 * Route context type for dynamic route
 */
type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

// ============================================================================
// SECTION 3: HANDLER FUNCTIONS
// ============================================================================

/**
 * PUT /api/serviceable-areas/[id]
 *
 * Description: Updates a serviceable area for the authenticated tenant
 *
 * Authentication: Required
 * Authorization: Authenticated diagnostic center users
 *
 * Request:
 * - Params: id (serviceable area ID)
 * - Body: { areaName?, city?, state?, homeCollectionFee? }
 *
 * Response:
 * - 200: Updated serviceable area
 * - 400: Validation error
 * - 401: Unauthorized
 * - 404: Serviceable area not found
 * - 500: Internal server error
 *
 * Rate Limit: 30 requests/minute
 */
async function putHandler(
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

  try {
    // ------------------------------------------------------------------------
    // Step 2: Extract and Validate Input
    // ------------------------------------------------------------------------
    const { id } = await context.params;
    const body = await req.json();
    const validation = UpdateServiceableAreaSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Validation error",
          details: validation.error.errors,
        },
        { status: 400 },
      );
    }

    const data = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const area = await DiagnosticServiceableAreaService.updateServiceableArea(
      user.tenantId,
      id,
      data,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(area);
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error updating serviceable area:", error);

    // Handle specific error types
    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json({ error: error.message }, { status: 404 });
      }

      if (error.message.includes("required")) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to update serviceable area" },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/serviceable-areas/[id]
 *
 * Description: Deletes a serviceable area for the authenticated tenant
 *
 * Authentication: Required
 * Authorization: Authenticated diagnostic center users
 *
 * Request:
 * - Params: id (serviceable area ID)
 *
 * Response:
 * - 200: { success: true }
 * - 401: Unauthorized
 * - 404: Serviceable area not found
 * - 500: Internal server error
 *
 * Rate Limit: 30 requests/minute
 */
async function deleteHandler(
  _req: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // ------------------------------------------------------------------------
    // Step 2: Extract Input
    // ------------------------------------------------------------------------
    const { id } = await context.params;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const result = await DiagnosticServiceableAreaService.deleteServiceableArea(
      user.tenantId,
      id,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(result);
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error deleting serviceable area:", error);

    // Handle specific error types
    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json({ error: error.message }, { status: 404 });
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to delete serviceable area" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING
// ============================================================================

export const PUT = withRateLimit(putHandler, RateLimitPresets.userManagement);
export const DELETE = withRateLimit(
  deleteHandler,
  RateLimitPresets.userManagement,
);
