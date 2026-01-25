/**
 * API Route: GET /api/results/[id]
 *
 * MANDATORY: Follows api-template.ts structure
 *
 * Description: Get a single lab result by ID with full details
 *
 * Authentication: Required
 * Authorization: Lab staff and authorized users
 *
 * Request:
 * - Params: { id: string } - Result ID
 *
 * Response:
 * - 200: { report: {...}, testNamesMap: {...}, tenant: {...} }
 * - 401: Unauthorized
 * - 403: Forbidden (tenant mismatch)
 * - 404: Report not found
 * - 500: Server error
 *
 * Rate Limit: 60 requests/minute (general)
 */

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  ResultService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

type RouteContext = {
  params: Promise<{ id: string }>;
};

// ============================================================================
// SECTION 2: HANDLER FUNCTION
// ============================================================================

async function getResultHandler(req: NextRequest, context: RouteContext) {
  // Step 1: Authentication
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    // Step 2: Extract route parameters
    const { id } = await context.params;
    const tenantId = user.tenantId;

    // Step 3: Service call - Get result with full details
    const result = await ResultService.getResultById(tenantId, id);

    if (!result) {
      return new NextResponse("Report not found", { status: 404 });
    }

    // Step 4: Tenant isolation check
    if (result.report.tenantId !== tenantId) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    // Step 5: Response
    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Error fetching result:", error);

    // Handle specific error types
    if (error.message.includes("not found")) {
      return new NextResponse(error.message, { status: 404 });
    }

    const message = error instanceof Error ? error.message : "Unknown error";
    return new NextResponse(message, { status: 500 });
  }
}

// ============================================================================
// SECTION 3: EXPORT WITH RATE LIMITING
// ============================================================================

/**
 * Export handler with rate limiting
 * Rate limit: 60 requests/minute (general preset)
 */
export const GET = withRateLimit(getResultHandler, RateLimitPresets.general);

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [x] Section 1: Types defined
// [x] Section 2: Handler function complete
// [x] Section 3: Exported with rate limiting
// [x] Uses service layer (no raw DB)
// [x] Uses getDiagnosticTenantContext in service
// [x] Validation schemas defined (N/A - GET with route param)
// [x] Proper error handling
// [x] API contract unchanged
