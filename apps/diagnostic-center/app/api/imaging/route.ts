import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  ImagingServiceService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import {
  CreateImagingServiceSchema,
  validateRequest,
} from "@/lib/validation/schemas";

// ============================================================================
// HANDLER FUNCTIONS
// ============================================================================

/**
 * GET /api/imaging
 *
 * Description: Retrieve all imaging services for the authenticated tenant
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenantId
 *
 * Request:
 * - Query: None (future: category, isActive, search filters)
 *
 * Response:
 * - 200: Array of imaging services with equipment relation
 * - 401: Unauthorized (missing or invalid authentication)
 * - 500: Internal server error
 *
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
    // No query parameters currently used, but structure ready for future filters

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const services = await ImagingServiceService.getImagingServices(
      user.tenantId,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(services);
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("Error fetching imaging services:", error);
    return NextResponse.json(
      { error: "Failed to fetch imaging services" },
      { status: 500 },
    );
  }
}

/**
 * POST /api/imaging
 *
 * Description: Create a new imaging service for the authenticated tenant
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenantId
 *
 * Request:
 * - Body: Imaging service data (validated by CreateImagingServiceSchema)
 *
 * Response:
 * - 201: Created imaging service
 * - 400: Validation error
 * - 401: Unauthorized (missing or invalid authentication)
 * - 500: Internal server error
 *
 * Rate Limit: 60 requests per minute (general preset)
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
    const validation = validateRequest(CreateImagingServiceSchema, body);
    if (!validation.success) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const data = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const service = await ImagingServiceService.createImagingService(
      user.tenantId,
      data,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(service, { status: 201 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("Error creating imaging service:", error);
    return NextResponse.json(
      { error: "Failed to create imaging service" },
      { status: 500 },
    );
  }
}

// ============================================================================
// EXPORTS WITH RATE LIMITING
// ============================================================================

export const GET = withRateLimit(getHandler, RateLimitPresets.general);
export const POST = withRateLimit(postHandler, RateLimitPresets.general);
