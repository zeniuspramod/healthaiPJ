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
 * Request body validation schema for package creation
 */
const CreatePackageSchema = z.object({
  code: z.string().min(1, "Package code is required"),
  name: z.string().min(1, "Package name is required"),
  category: z.string().optional(),
  description: z.string().optional(),
  discountPercent: z.number().min(0).max(100).optional(),
  testIds: z.array(z.string()).min(1, "At least one test is required"),
  isActive: z.boolean().optional(),
  isCorporate: z.boolean().optional(),
  b2bPrice: z.number().optional(),
});

/**
 * Query parameter validation schema for package filtering
 */
const QuerySchema = z.object({
  category: z.string().optional(),
  isActive: z.enum(["true", "false"]).optional(),
  isCorporate: z.enum(["true", "false"]).optional(),
});

// ============================================================================
// SECTION 2: HANDLER FUNCTIONS
// ============================================================================

/**
 * GET /api/packages
 *
 * Description: Retrieve all test packages for the authenticated tenant
 *
 * Authentication: Required
 * Authorization: Tenant users only
 *
 * Query Parameters:
 * - category (optional): Filter by package category (e.g., "Health Checkup", "Diabetes")
 * - isActive (optional): Filter by active status ("true" or "false")
 * - isCorporate (optional): Filter by corporate flag ("true" or "false")
 *
 * Response:
 * - 200: Array of packages with test details
 * - 401: Unauthorized (missing or invalid authentication)
 * - 500: Internal server error
 *
 * Rate Limit: 60 requests per minute
 */
async function getPackagesHandler(request: NextRequest): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // ------------------------------------------------------------------------
    // Step 2: Extract and Validate Query Parameters
    // ------------------------------------------------------------------------
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category") || undefined;
    const isActiveParam = searchParams.get("isActive");
    const isCorporateParam = searchParams.get("isCorporate");

    // Convert string parameters to boolean
    const isActive =
      isActiveParam === "true"
        ? true
        : isActiveParam === "false"
          ? false
          : undefined;
    const isCorporate =
      isCorporateParam === "true"
        ? true
        : isCorporateParam === "false"
          ? false
          : undefined;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const packages = await PackageService.getPackages(user.tenantId, {
      category,
      isActive,
      isCorporate,
    });

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(packages, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error fetching packages:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to fetch packages" },
      { status: 500 },
    );
  }
}

/**
 * POST /api/packages
 *
 * Description: Create a new test package with automatic pricing calculation
 *
 * Authentication: Required
 * Authorization: Tenant users only
 *
 * Request Body:
 * - code: Package code (required, unique)
 * - name: Package name (required)
 * - category: Package category (optional, defaults to "General")
 * - description: Package description (optional)
 * - discountPercent: Discount percentage (optional, defaults to 0, range: 0-100)
 * - testIds: Array of test IDs to include (required, must not be empty)
 * - isActive: Active status (optional, defaults to true)
 * - isCorporate: Corporate flag (optional, defaults to false)
 * - b2bPrice: B2B price (optional)
 *
 * Business Logic:
 * - Validates all test IDs exist and belong to tenant
 * - Calculates individualPrice as sum of all test MRPs
 * - Applies discount to calculate final package price
 * - Creates package and test associations atomically
 *
 * Response:
 * - 201: Created package with test details
 * - 400: Validation error (missing required fields, invalid data)
 * - 401: Unauthorized
 * - 500: Internal server error (duplicate code, tests not found)
 *
 * Rate Limit: 30 requests per minute
 */
async function createPackageHandler(
  request: NextRequest,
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
    // Step 2: Extract and Validate Request Body
    // ------------------------------------------------------------------------
    const body = await request.json();

    // Validate using Zod schema
    const validation = CreatePackageSchema.safeParse(body);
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
    const newPackage = await PackageService.createPackage({
      tenantId: user.tenantId,
      code: data.code,
      name: data.name,
      category: data.category || "General",
      description: data.description,
      discountPercent: data.discountPercent || 0,
      isCorporate: data.isCorporate || false,
      b2bPrice: data.b2bPrice,
      testIds: data.testIds,
    });

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(newPackage, { status: 201 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error creating package:", error);

    if (error instanceof Error) {
      // Handle specific error types
      if (error.message.includes("Unique constraint")) {
        return NextResponse.json(
          { error: "Package code already exists" },
          { status: 400 },
        );
      }

      if (error.message.includes("not found")) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to create package" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 3: EXPORTS WITH RATE LIMITING
// ============================================================================

/**
 * Export GET handler with rate limiting
 */
export const GET = withRateLimit(getPackagesHandler, RateLimitPresets.general);

/**
 * Export POST handler with rate limiting
 */
export const POST = withRateLimit(
  createPackageHandler,
  RateLimitPresets.userManagement,
);
