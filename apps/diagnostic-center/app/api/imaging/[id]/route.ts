import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  ImagingServiceService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

/**
 * Route context type for dynamic [id] parameter
 */
type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

// ============================================================================
// HANDLER FUNCTIONS
// ============================================================================

/**
 * GET /api/imaging/[id]
 *
 * Description: Retrieve a single imaging service by ID
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenantId
 *
 * Request:
 * - Params: id (imaging service ID)
 *
 * Response:
 * - 200: Imaging service object with equipment relation
 * - 401: Unauthorized (missing or invalid authentication)
 * - 404: Imaging service not found or doesn't belong to tenant
 * - 500: Internal server error
 *
 * Rate Limit: 60 requests per minute (general preset)
 */
async function getHandler(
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

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const service = await ImagingServiceService.getImagingServiceById(
      user.tenantId,
      id,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    if (!service) {
      return NextResponse.json(
        { error: "Imaging service not found" },
        { status: 404 },
      );
    }

    return NextResponse.json(service);
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("Error fetching imaging service:", error);
    return NextResponse.json(
      { error: "Failed to fetch imaging service" },
      { status: 500 },
    );
  }
}

/**
 * PUT /api/imaging/[id]
 *
 * Description: Update an existing imaging service
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenantId
 *
 * Request:
 * - Params: id (imaging service ID)
 * - Body: Imaging service update data
 *
 * Response:
 * - 200: Updated imaging service
 * - 401: Unauthorized
 * - 404: Imaging service not found or doesn't belong to tenant
 * - 500: Internal server error
 *
 * Rate Limit: 30 requests per minute (userManagement preset)
 */
async function putHandler(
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
    const {
      code,
      name,
      category,
      subCategory,
      mrp,
      b2bPrice,
      duration,
      turnaroundTime,
      equipmentId,
      requiresFasting,
      requiresContrast,
      requiresConsent,
      radiationExposure,
      preparation,
      gstRate,
      hsnCode,
      isActive,
    } = body;

    // Map request fields to service input
    // Note: 'duration' from request maps to 'testingDuration' in database
    const updateData: any = {};
    if (code !== undefined) updateData.code = code;
    if (name !== undefined) updateData.name = name;
    if (category !== undefined) updateData.category = category;
    if (subCategory !== undefined) updateData.subCategory = subCategory || null;
    if (mrp !== undefined) updateData.mrp = mrp;
    if (b2bPrice !== undefined) updateData.b2bPrice = b2bPrice || null;
    if (duration !== undefined) updateData.testingDuration = duration || 30;
    if (turnaroundTime !== undefined)
      updateData.turnaroundTime = turnaroundTime || 24;
    if (equipmentId !== undefined) updateData.equipmentId = equipmentId;
    if (requiresFasting !== undefined)
      updateData.requiresFasting = requiresFasting || false;
    if (requiresContrast !== undefined)
      updateData.requiresContrast = requiresContrast || false;
    if (requiresConsent !== undefined)
      updateData.requiresConsent = requiresConsent || false;
    if (radiationExposure !== undefined)
      updateData.radiationExposure = radiationExposure || null;
    if (preparation !== undefined) updateData.preparation = preparation || null;
    if (gstRate !== undefined) updateData.gstRate = gstRate || 5;
    if (hsnCode !== undefined) updateData.hsnCode = hsnCode || null;
    if (isActive !== undefined) updateData.isActive = isActive ?? true;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const service = await ImagingServiceService.updateImagingService(
      user.tenantId,
      id,
      updateData,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    if (!service) {
      return NextResponse.json(
        { error: "Imaging service not found" },
        { status: 404 },
      );
    }

    return NextResponse.json(service);
  } catch (error: any) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("Error updating imaging service:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update imaging service" },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/imaging/[id]
 *
 * Description: Delete an imaging service
 *
 * Authentication: Required
 * Authorization: Authenticated users with valid tenantId
 *
 * Request:
 * - Params: id (imaging service ID)
 *
 * Response:
 * - 200: Success confirmation
 * - 401: Unauthorized
 * - 404: Imaging service not found or doesn't belong to tenant
 * - 500: Internal server error
 *
 * Rate Limit: 30 requests per minute (userManagement preset)
 */
async function deleteHandler(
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

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const result = await ImagingServiceService.deleteImagingService(
      user.tenantId,
      id,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    if (!result) {
      return NextResponse.json(
        { error: "Imaging service not found" },
        { status: 404 },
      );
    }

    return NextResponse.json(result);
  } catch (error: any) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("Error deleting imaging service:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete imaging service" },
      { status: 500 },
    );
  }
}

// ============================================================================
// EXPORTS WITH RATE LIMITING
// ============================================================================

export const GET = withRateLimit(getHandler, RateLimitPresets.general);
export const PUT = withRateLimit(putHandler, RateLimitPresets.userManagement);
export const DELETE = withRateLimit(
  deleteHandler,
  RateLimitPresets.userManagement,
);
