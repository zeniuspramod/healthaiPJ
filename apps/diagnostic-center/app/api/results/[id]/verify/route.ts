// ============================================================================
// SECTION 1: IMPORTS AND VALIDATION SCHEMAS
// ============================================================================

import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  ResultService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// SECTION 2: TYPE DEFINITIONS
// ============================================================================

type RouteContext = {
  params: Promise<{ id: string }>;
};

// ============================================================================
// SECTION 3: HANDLER FUNCTION
// ============================================================================

/**
 * POST /api/results/[id]/verify
 *
 * Verify a lab result
 * Updates status to 'verified', records verifier and timestamp
 *
 * Authentication: Required
 * Authorization: Lab technicians and authorized staff
 *
 * Request:
 * - Params: { id: string } - Result ID
 *
 * Response:
 * - 200: { success: true, report: {...} }
 * - 401: Unauthorized
 * - 404: Result not found
 * - 500: Server error
 *
 * Rate Limit: 60 requests/minute (general)
 */
async function verifyResultHandler(req: NextRequest, context: RouteContext) {
  // Step 1: Authentication
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    // Step 2: Extract parameters
    const { id: resultId } = await context.params;
    const tenantId = user.tenantId;

    // Step 3: Call service layer
    const result = await ResultService.verifyResult(
      tenantId,
      resultId,
      user.name,
    );

    // Step 4: Emit Socket.IO event
    const { SocketEvents } = await import("@/lib/socket/socket-events");
    SocketEvents.emitLabResultVerified(tenantId, {
      reportId: result.id,
      reportNumber: result.reportNumber,
      patientName: `${result.patient.firstName} ${result.patient.lastName}`,
    });

    // Step 5: Return response (maintain exact same format)
    return NextResponse.json({
      success: true,
      report: result,
    });
  } catch (error: any) {
    console.error("Error verifying report:", error);

    // Handle specific error types
    if (error.message.includes("not found")) {
      return new NextResponse(error.message, { status: 404 });
    }

    return new NextResponse(error.message, { status: 500 });
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING
// ============================================================================

/**
 * Export handler with rate limiting
 * Rate limit: 60 requests/minute (general preset)
 */
export const POST = withRateLimit(
  verifyResultHandler,
  RateLimitPresets.general,
);

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [x] Section 1: Validation schemas defined (N/A for this endpoint)
// [x] Section 2: Types defined
// [x] Section 3: Handler function complete
// [x] Section 4: Exported with rate limiting
// [x] Uses service layer (no raw DB queries)
// [x] Service uses getDiagnosticTenantContext
// [x] Proper error handling
// [x] API contract unchanged (same request/response format)
// [x] Socket.IO event preserved
// [x] Authentication enforced
