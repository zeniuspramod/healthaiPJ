/**
 * API Route: /api/referring-providers
 *
 * MANDATORY: Follows api-template.ts structure
 */

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  ReferringProviderService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS
// ============================================================================

/**
 * Query parameter validation schema for GET
 */
const QuerySchema = z.object({
  q: z.string().optional(),
});

/**
 * Request body validation schema for POST
 */
const CreateProviderSchema = z.object({
  type: z.enum(["doctor", "hospital", "clinic"]).optional(),
  name: z.string().min(1, "Name is required"),
  phone: z.string().min(10, "Phone number is required"),
  email: z.string().email().optional().or(z.literal("")),
  hospitalName: z.string().optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  commissionType: z.enum(["percentage", "fixed"]).optional(),
  commissionValue: z.number().min(0).optional(),
  bankName: z.string().optional(),
  accountNumber: z.string().optional(),
  ifscCode: z.string().optional(),
  panNumber: z.string().optional(),
});

// ============================================================================
// SECTION 2: HANDLER FUNCTIONS
// ============================================================================

/**
 * GET /api/referring-providers
 *
 * Description: Retrieve referring providers with optional search
 *
 * Authentication: Required
 * Authorization: Tenant users only
 *
 * Request:
 * - Query: q (optional) - Search query string (min 3 chars for search mode)
 *
 * Response:
 * - 200: Array of providers (limited fields for search, full details for list)
 * - 401: Unauthorized
 * - 500: Internal Server Error
 *
 * Rate Limit: 60 requests/minute
 */
async function getReferringProvidersHandler(
  req: NextRequest,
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
    const { searchParams } = new URL(req.url);
    const query = searchParams.get("q") || "";

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const providers = await ReferringProviderService.getReferringProviders(
      user.tenantId,
      { search: query },
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(providers);
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error fetching referring providers:", error);

    if (error instanceof Error) {
      return NextResponse.json(
        { error: "Internal Server Error", details: error.message },
        { status: 500 },
      );
    }

    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

/**
 * POST /api/referring-providers
 *
 * Description: Create a new referring provider (doctor, hospital, or clinic)
 *
 * Authentication: Required
 * Authorization: Tenant users only
 *
 * Request:
 * - Body: Provider data (name, phone required; type, email, address, commission details optional)
 *
 * Response:
 * - 200: Created provider object
 * - 400: Validation error
 * - 401: Unauthorized
 * - 500: Internal Server Error
 *
 * Rate Limit: 30 requests/minute
 */
async function createReferringProviderHandler(
  req: NextRequest,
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
    const body = await req.json();
    const validation = CreateProviderSchema.safeParse(body);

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
    const provider = await ReferringProviderService.createReferringProvider(
      user.tenantId,
      data,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(provider, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error creating referring provider:", error);

    if (error instanceof Error) {
      return NextResponse.json(
        { error: "Internal Server Error", details: error.message },
        { status: 500 },
      );
    }

    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 3: EXPORT WITH RATE LIMITING
// ============================================================================

export const GET = withRateLimit(
  getReferringProvidersHandler,
  RateLimitPresets.general,
);

export const POST = withRateLimit(
  createReferringProviderHandler,
  RateLimitPresets.userManagement,
);
