import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { VendorService } from "@healthai/services";
import { withRateLimit, RateLimitPresets } from "@healthai/services";
import {
  CreateVendorSchema,
  validateRequest,
} from "@/lib/validation/inventory-schemas";

/**
 * GET /api/vendors
 *
 * Description: Fetch all vendors with optional activeOnly filter
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenantId
 *
 * Request:
 * - Query: activeOnly (optional) - "true" for active only, "false" for inactive only, omit for all
 *
 * Response:
 * - 200: Array of vendors
 * - 401: Unauthorized (missing or invalid authentication)
 * - 500: Internal server error
 *
 * PWA: No caching - vendor data changes frequently
 * Rate Limit: 60 requests per minute (general preset)
 */
async function getHandler(request: NextRequest): Promise<NextResponse> {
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
    const { searchParams } = new URL(request.url);
    const activeOnlyParam = searchParams.get("activeOnly");

    // Handle three cases: all (no param), active (true), inactive (false)
    let filter: { isActive?: boolean } = {};
    if (activeOnlyParam === "true") {
      filter = { isActive: true };
    } else if (activeOnlyParam === "false") {
      filter = { isActive: false };
    }
    // If activeOnlyParam is null, filter remains {} (fetch all)

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const vendors = await VendorService.findMany(user.tenantId, filter);

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(vendors, { status: 200 });
  } catch (error: unknown) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    console.error("[Vendor API] Failed to fetch vendors", {
      error: errorMessage,
      tenantId: user.tenantId,
    });
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

/**
 * POST /api/vendors
 *
 * Description: Create new vendor
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenantId
 *
 * Request:
 * - Body: Vendor data (name, code, contactPerson, email, phone, address, etc.)
 *
 * Response:
 * - 201: Created vendor
 * - 400: Validation error
 * - 401: Unauthorized (missing or invalid authentication)
 * - 500: Internal server error
 *
 * PWA: No caching
 * Rate Limit: 30 requests per minute (userManagement preset)
 */
async function postHandler(request: NextRequest): Promise<NextResponse> {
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
    const body = await request.json();

    // Validate request body
    const validation = validateRequest(CreateVendorSchema, body);
    if (!validation.success) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const vendor = await VendorService.create(user.tenantId, validation.data);

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(vendor, { status: 201 });
  } catch (error: unknown) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    console.error("[Vendor API] Failed to create vendor", {
      error: errorMessage,
      tenantId: user.tenantId,
    });
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}

export const GET = withRateLimit(getHandler, RateLimitPresets.general);
export const POST = withRateLimit(postHandler, RateLimitPresets.userManagement);
