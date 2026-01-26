import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  QueueService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS
// ============================================================================

// No validation schemas needed for GET endpoint with no parameters

// ============================================================================
// SECTION 2: TYPE DEFINITIONS
// ============================================================================

// No additional types needed

// ============================================================================
// SECTION 3: HANDLER FUNCTION
// ============================================================================

/**
 * GET /api/queue/active
 *
 * Description: Retrieves the active patient queue and statistics
 *
 * Authentication: Required
 * Authorization: Tenant users only
 *
 * Request:
 * - No parameters required
 *
 * Response:
 * - 200: Success with queue data and statistics
 *   {
 *     queue: QueueItem[],
 *     stats: {
 *       total: number,
 *       waiting: number,
 *       sampling: number,
 *       processing: number,
 *       urgent: number
 *     }
 *   }
 * - 401: Unauthorized (no tenant ID)
 * - 500: Internal server error
 *
 * PWA: No caching (real-time data)
 * Rate Limit: 60 requests per minute
 */
async function getActiveQueueHandler(req: NextRequest): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return NextResponse.json(
      { error: "Unauthorized", details: "No tenant ID found" },
      { status: 401 },
    );
  }

  try {
    // ------------------------------------------------------------------------
    // Step 2: Extract and Validate Input
    // ------------------------------------------------------------------------
    // No input parameters for this endpoint

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer
    // ------------------------------------------------------------------------
    const queue = await QueueService.getActiveQueue(user.tenantId);
    const stats = await QueueService.getQueueStats(user.tenantId);

    // ------------------------------------------------------------------------
    // Step 4: Return Response
    // ------------------------------------------------------------------------
    return NextResponse.json(
      {
        queue: queue || [],
        stats: stats || {},
      },
      {
        status: 200,
        headers: {
          // No caching for real-time queue data
          "Cache-Control": "no-store, must-revalidate",
        },
      },
    );
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling
    // ------------------------------------------------------------------------
    console.error("[API] Error fetching queue:", error);

    // Handle specific error types
    if (error instanceof Error) {
      return NextResponse.json(
        { error: "Internal Server Error", details: error.message },
        { status: 500 },
      );
    }

    // Unknown error
    return NextResponse.json(
      {
        error: "Internal Server Error",
        details: "An unexpected error occurred",
      },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING
// ============================================================================

/**
 * Export handler with rate limiting
 * Using general preset: 60 requests per minute
 */
export const GET = withRateLimit(
  getActiveQueueHandler,
  RateLimitPresets.general,
);
