// ============================================================================
// ALL IMPORTS AT THE TOP - NO CODE BETWEEN IMPORTS
// ============================================================================

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  PackageService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS
// ============================================================================

/**
 * Request body validation schema for package update
 */
const UpdatePackageSchema = z.object({
  name: z.string().min(1, "Package name is required").optional(),
  category: z.string().optional(),
  description: z.string().optional(),
  discountPercent: z.number().min(0).max(100).optional(),
  testIds: z
    .array(z.string())
    .min(1, "At least one test is required")
    .optional(),
  isActive: z.boolean().optional(),
  b2bPrice: z.number().optional(),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS
// ============================================================================

/**
 * Route context type for dynamic package ID route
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
 * PUT /api/packages/[id]
 *
 * Description: Update an existing test package
 *
 * Authentication: Required
 * Authorization: Tenant users only
 *
 * URL Parameters:
 * - id: Package ID to update
 *
 * Request Body (all fields optional):
 * - name: Package name
 * - category: Package category
 * - description: Package description
 * - discountPercent: Discount percentage (range: 0-100)
 * - testIds: Array of test IDs (if provided, replaces all test associations)
 * - isActive: Active status
 * - b2bPrice: B2B price
 *
 * Business Logic:
 * - If testIds provided, recalculates pricing and replaces all test associations
 * - Validates package exists and belongs to tenant
 * - Maintains tenant isolation
 *
 * Response:
 * - 200: Updated package with test details
 * - 400: Validation error (invalid data, tests not found)
 * - 401: Unauthorized
 * - 404: Package not found
 * - 500: Internal server error
 *
 * Rate Limit: 60 requests per minute
 */
async function updatePackageHandler(
  request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // ------------------------------------------------------------------------
    // Step 2: Extract and Validate Input
    // ------------------------------------------------------------------------
    const { id } = await context.params;
    const body = await request.json();

    // Validate using Zod schema
    const validation = UpdatePackageSchema.safeParse(body);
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
    const updatedPackage = await PackageService.updatePackage(
      user.tenantId,
      id,
      data,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(updatedPackage, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error updating package:", error);

    if (error instanceof Error) {
      // Handle specific error types
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Package not found" },
          { status: 404 },
        );
      }

      if (error.message.includes("tests not found")) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to update package" },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/packages/[id]
 *
 * Description: Delete a test package (soft delete)
 *
 * Authentication: Required
 * Authorization: Tenant users only
 *
 * URL Parameters:
 * - id: Package ID to delete
 *
 * Business Logic:
 * - Performs soft delete by setting isActive to false
 * - Preserves package data for historical records
 * - Package can be reactivated later if needed
 * - Validates package exists and belongs to tenant
 *
 * Response:
 * - 200: Success confirmation
 * - 401: Unauthorized
 * - 404: Package not found
 * - 500: Internal server error
 *
 * Rate Limit: 60 requests per minute
 */
async function deletePackageHandler(
  request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // ------------------------------------------------------------------------
    // Step 2: Extract URL Parameters
    // ------------------------------------------------------------------------
    const { id } = await context.params;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    await PackageService.deletePackage(user.tenantId, id);

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(
      { success: true, message: "Package deleted successfully" },
      { status: 200 },
    );
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error deleting package:", error);

    if (error instanceof Error) {
      // Handle specific error types
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Package not found" },
          { status: 404 },
        );
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to delete package" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORTS WITH RATE LIMITING
// ============================================================================

/**
 * Export PUT handler with rate limiting
 */
export const PUT = withRateLimit(
  updatePackageHandler,
  RateLimitPresets.general,
);

/**
 * Export DELETE handler with rate limiting
 */
export const DELETE = withRateLimit(
  deletePackageHandler,
  RateLimitPresets.general,
);
