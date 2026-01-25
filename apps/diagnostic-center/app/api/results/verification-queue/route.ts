/**
 * API Route: GET /api/results/verification-queue
 *
 * MANDATORY: Follows api-template.ts structure
 *
 * Description: Fetches the verification queue containing lab results
 * that need verification or have been verified but not yet released.
 *
 * Authentication: Required
 * Authorization: Authenticated users with tenantId
 *
 * Request:
 * - Query: None
 *
 * Response:
 * - 200: Array of verification queue items
 * - 401: Unauthorized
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
// SECTION 1: VALIDATION SCHEMAS (Not needed for this GET endpoint)
// ============================================================================

// No request body or query parameters to validate

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Not needed for this endpoint)
// ============================================================================

// No dynamic route parameters

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

async function getVerificationQueueHandler(
  req: NextRequest,
): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication (Required)
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // ------------------------------------------------------------------------
    // Step 2: Call Service Layer (NO raw DB queries)
    // ------------------------------------------------------------------------
    const verificationQueue = await ResultService.getVerificationQueue(
      user.tenantId,
    );

    // ------------------------------------------------------------------------
    // Step 3: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(verificationQueue, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 4: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error fetching verification queue:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

export const GET = withRateLimit(
  getVerificationQueueHandler,
  RateLimitPresets.general,
);

// ============================================================================
// TEMPLATE CHECKLIST
// ============================================================================
// [x] Section 1: Validation schemas defined (N/A for this endpoint)
// [x] Section 2: Types defined (N/A for this endpoint)
// [x] Section 3: Handler function complete
// [x] Section 4: Exported with rate limiting
// [x] Authentication check present
// [x] Input validation present (N/A - no input)
// [x] Service layer used (NO raw DB)
// [x] Error handling complete
// [x] JSDoc comments complete
// [x] No business logic in handler
// [x] No raw database queries
