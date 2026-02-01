/**
 * Branding Configuration API Routes
 *
 * MANDATORY: Follows api-template.ts structure
 *
 * GET  /api/settings/branding - Get branding configuration
 * PUT  /api/settings/branding - Update branding configuration
 */

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  BrandingQueryService,
  BrandingUpdateService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { BrandingConfigSchema } from "@/lib/validation/branding-schema";

// ============================================================================
// GET HANDLER
// ============================================================================

/**
 * GET /api/settings/branding
 *
 * Description: Retrieve current branding configuration
 *
 * Authentication: Required
 * Authorization: Admin users only
 *
 * Response:
 * - 200: Branding configuration
 * - 401: Unauthorized
 * - 404: Configuration not found
 * - 500: Server error
 *
 * Rate Limit: 60 requests/minute
 */
async function getBrandingHandler(req: NextRequest): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ------------------------------------------------------------------------
  // Step 2: Call Service Layer
  // ------------------------------------------------------------------------
  try {
    const config = await BrandingQueryService.getBrandingConfig(user.tenantId);

    // ------------------------------------------------------------------------
    // Step 3: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(config, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 4: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in GET /api/settings/branding:", error);

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Configuration not found" },
          { status: 404 },
        );
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

// ============================================================================
// PUT HANDLER
// ============================================================================

/**
 * PUT /api/settings/branding
 *
 * Description: Update branding configuration
 *
 * Authentication: Required
 * Authorization: Admin users only
 *
 * Request:
 * - Body: BrandingConfigInput (legalName, address, gstin, phone, email)
 *
 * Response:
 * - 200: Updated configuration
 * - 400: Validation error
 * - 401: Unauthorized
 * - 404: Configuration not found
 * - 500: Server error
 *
 * Rate Limit: 30 requests/minute
 */
async function updateBrandingHandler(req: NextRequest): Promise<NextResponse> {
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
    const body = await req.json();
    const validation = BrandingConfigSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Validation error",
          details: validation.error.errors.map((e) => ({
            field: e.path.join("."),
            message: e.message,
          })),
        },
        { status: 400 },
      );
    }

    const data = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const updated = await BrandingUpdateService.updateBrandingConfig(
      user.tenantId,
      data,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in PUT /api/settings/branding:", error);

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Configuration not found" },
          { status: 404 },
        );
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

// ============================================================================
// EXPORT WITH RATE LIMITING
// ============================================================================

export const GET = withRateLimit(getBrandingHandler, RateLimitPresets.general);

export const PUT = withRateLimit(
  updateBrandingHandler,
  RateLimitPresets.userManagement,
);
