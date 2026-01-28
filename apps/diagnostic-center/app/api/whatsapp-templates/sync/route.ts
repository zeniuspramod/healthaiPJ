import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  WhatsAppTemplateService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS
// ============================================================================

/**
 * Request validation schema for POST
 */
const SyncTemplatesSchema = z.object({
  templateIds: z
    .array(z.string())
    .min(1, "At least one template ID is required"),
});

// ============================================================================
// SECTION 2: HANDLER FUNCTIONS
// ============================================================================

/**
 * POST /api/whatsapp-templates/sync
 *
 * Description: Sync templates from global templates
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Body: { templateIds: string[] }
 *
 * Response:
 * - 200: Sync result with synced templates
 * - 400: Validation error
 * - 401: Unauthorized
 * - 500: Server error
 *
 * Rate Limit: 30 requests/minute
 */
async function syncTemplatesHandler(req: NextRequest): Promise<NextResponse> {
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
    const validation = SyncTemplatesSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    const { templateIds } = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const synced = [];
    for (const templateId of templateIds) {
      try {
        const template = await WhatsAppTemplateService.importGlobalTemplate(
          user.tenantId,
          templateId,
        );
        synced.push(template);
      } catch (error) {
        console.error(`Failed to sync template ${templateId}:`, error);
      }
    }

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json({
      success: true,
      synced: synced.length,
      templates: synced,
    });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/whatsapp-templates/sync:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to sync templates" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 3: EXPORT WITH RATE LIMITING
// ============================================================================

/**
 * Export POST handler with user management rate limiting (30 req/min)
 */
export const POST = withRateLimit(
  syncTemplatesHandler,
  RateLimitPresets.userManagement,
);
