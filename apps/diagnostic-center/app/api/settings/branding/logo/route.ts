/**
 * Logo Management API Routes
 *
 * MANDATORY: Follows api-template.ts structure
 *
 * POST   /api/settings/branding/logo - Upload logo
 * DELETE /api/settings/branding/logo - Delete logo
 */

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  BrandingLogoService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// CONSTANTS
// ============================================================================

const ALLOWED_FILE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/svg+xml",
];
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB

// ============================================================================
// POST HANDLER
// ============================================================================

/**
 * POST /api/settings/branding/logo
 *
 * Description: Upload logo image
 *
 * Authentication: Required
 * Authorization: Admin users only
 *
 * Request:
 * - Body: multipart/form-data with file field
 *
 * Validation:
 * - File type: PNG, JPG, JPEG, SVG
 * - Max size: 2MB
 *
 * Response:
 * - 200: { logoUrl: string, message: string }
 * - 400: Invalid file type or size
 * - 401: Unauthorized
 * - 500: Upload failed
 *
 * Rate Limit: 10 requests/minute
 */
async function uploadLogoHandler(req: NextRequest): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate File
  // ------------------------------------------------------------------------
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Validate file type
    if (!ALLOWED_FILE_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: "File type must be PNG, JPG, or SVG" },
        { status: 400 },
      );
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: "File size must not exceed 2MB" },
        { status: 400 },
      );
    }

    // Convert file to Buffer
    const arrayBuffer = await file.arrayBuffer();
    const fileBuffer = Buffer.from(arrayBuffer);

    // Generate unique filename
    const extension = file.name.split(".").pop() || "png";
    const filename = `logo-${Date.now()}.${extension}`;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const logoUrl = await BrandingLogoService.uploadLogo(
      user.tenantId,
      filename,
      fileBuffer,
      file.type,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(
      {
        logoUrl,
        message: "Logo uploaded successfully",
      },
      { status: 200 },
    );
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in POST /api/settings/branding/logo:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to upload logo" },
      { status: 500 },
    );
  }
}

// ============================================================================
// DELETE HANDLER
// ============================================================================

/**
 * DELETE /api/settings/branding/logo
 *
 * Description: Remove logo image
 *
 * Authentication: Required
 * Authorization: Admin users only
 *
 * Response:
 * - 200: { message: string }
 * - 401: Unauthorized
 * - 404: No logo to delete
 * - 500: Deletion failed
 *
 * Rate Limit: 10 requests/minute
 */
async function deleteLogoHandler(req: NextRequest): Promise<NextResponse> {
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
    await BrandingLogoService.deleteLogo(user.tenantId);

    // ------------------------------------------------------------------------
    // Step 3: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(
      { message: "Logo deleted successfully" },
      { status: 200 },
    );
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 4: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in DELETE /api/settings/branding/logo:", error);

    if (error instanceof Error) {
      if (error.message.includes("No logo")) {
        return NextResponse.json(
          { error: "No logo to delete" },
          { status: 404 },
        );
      }

      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Configuration not found" },
          { status: 404 },
        );
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to delete logo" },
      { status: 500 },
    );
  }
}

// ============================================================================
// EXPORT WITH RATE LIMITING
// ============================================================================

export const POST = withRateLimit(
  uploadLogoHandler,
  RateLimitPresets.userManagement,
);

export const DELETE = withRateLimit(
  deleteLogoHandler,
  RateLimitPresets.userManagement,
);
