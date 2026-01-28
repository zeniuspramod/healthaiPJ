import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  WhatsAppTemplateService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// SECTION 1: HANDLER FUNCTIONS
// ============================================================================

/**
 * GET /api/whatsapp-templates/global
 *
 * Description: Browse available global templates
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - None
 *
 * Response:
 * - 200: Array of global templates
 * - 401: Unauthorized
 * - 500: Server error
 *
 * Rate Limit: 60 requests/minute
 */
async function getGlobalTemplatesHandler(
  req: NextRequest,
): Promise<NextResponse> {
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
    const templates = await WhatsAppTemplateService.browseGlobalTemplates();

    // ------------------------------------------------------------------------
    // Step 3: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(templates);
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 4: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error in /api/whatsapp-templates/global:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to fetch global templates" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 2: EXPORT WITH RATE LIMITING
// ============================================================================

/**
 * Export GET handler with general rate limiting (60 req/min)
 */
export const GET = withRateLimit(
  getGlobalTemplatesHandler,
  RateLimitPresets.general,
);
