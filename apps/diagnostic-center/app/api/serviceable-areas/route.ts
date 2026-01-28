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
 * Request validation schema for creating serviceable area
 */
const CreateServiceableAreaSchema = z.object({
  pincode: z
    .string()
    .length(6, "Pincode must be exactly 6 digits")
    .regex(/^\d{6}$/, "Pincode must contain only digits"),
  areaName: z.string().min(1, "Area name is required"),
  city: z.string().optional(),
  state: z.string().optional(),
  homeCollectionFee: z.number().positive().optional(),
});

// ============================================================================
// SECTION 2: HANDLER FUNCTIONS
// ============================================================================

/**
 * GET /api/serviceable-areas
 *
 * Description: Retrieves all serviceable areas for the authenticated tenant
 *
 * Authentication: Required
 * Authorization: Authenticated diagnostic center users
 *
 * Request:
 * - Query: None
 *
 * Response:
 * - 200: Array of serviceable areas
 * - 401: Unauthorized
 * - 500: Internal server error
 *
 * Rate Limit: 60 requests/minute
 */
async function getHandler(_req: NextRequest): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // ------------------------------------------------------------------------
    // Step 2: Call Service Layer
    // ------------------------------------------------------------------------
    const areas = await DiagnosticServiceableAreaService.getServiceableAreas(
      user.tenantId,
    );

    // ------------------------------------------------------------------------
    // Step 3: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(areas);
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 4: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error fetching serviceable areas:", error);

    return NextResponse.json(
      { error: "Failed to fetch serviceable areas" },
      { status: 500 },
    );
  }
}

/**
 * POST /api/serviceable-areas
 *
 * Description: Creates a new serviceable area for the authenticated tenant
 *
 * Authentication: Required
 * Authorization: Authenticated diagnostic center users
 *
 * Request:
 * - Body: { pincode, areaName, city?, state?, homeCollectionFee? }
 *
 * Response:
 * - 201: Created serviceable area
 * - 400: Validation error
 * - 401: Unauthorized
 * - 409: Pincode already exists
 * - 500: Internal server error
 *
 * Rate Limit: 30 requests/minute
 */
async function postHandler(req: NextRequest): Promise<NextResponse> {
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
    const body = await req.json();
    const validation = CreateServiceableAreaSchema.safeParse(body);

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
    const area = await DiagnosticServiceableAreaService.createServiceableArea(
      user.tenantId,
      data,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(area, { status: 201 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error creating serviceable area:", error);

    // Handle specific error types
    if (error instanceof Error) {
      if (error.message.includes("already exists")) {
        return NextResponse.json({ error: error.message }, { status: 409 });
      }

      if (
        error.message.includes("required") ||
        error.message.includes("pincode")
      ) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to create serviceable area" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 3: EXPORT WITH RATE LIMITING
// ============================================================================

export const GET = withRateLimit(getHandler, RateLimitPresets.general);
export const POST = withRateLimit(postHandler, RateLimitPresets.userManagement);
