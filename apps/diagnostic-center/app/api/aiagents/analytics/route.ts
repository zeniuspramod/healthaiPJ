import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  AIAgentAnalyticsService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * Query parameter validation schema
 */
const AnalyticsQuerySchema = z.object({
  agentId: z.string().optional(),
  channel: z.string().optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

type AnalyticsQuery = z.infer<typeof AnalyticsQuerySchema>;

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * GET /api/aiagents/analytics
 *
 * Description: Get comprehensive AI agent performance analytics
 *
 * Authentication: Required
 * Authorization: Any authenticated user with tenantId
 *
 * Query Parameters:
 * - agentId: Filter by specific agent (optional)
 * - channel: Filter by channel (voice, chat, whatsapp, email) (optional)
 * - startDate: Filter by start date (ISO 8601) (optional)
 * - endDate: Filter by end date (ISO 8601) (optional)
 *
 * Response:
 * - 200: { overview, byChannel, bySentiment, agentMetrics, toolUsageCount }
 * - 400: Validation error
 * - 401: Unauthorized
 * - 500: Internal server error
 *
 * Rate Limit: 60 requests/minute
 */
async function getAnalyticsHandler(
  request: NextRequest,
): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Authentication (Required for protected routes)
  // ------------------------------------------------------------------------
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input (Required)
  // ------------------------------------------------------------------------
  try {
    const { searchParams } = new URL(request.url);

    // Extract query parameters
    const queryParams = {
      agentId: searchParams.get("agentId") || undefined,
      channel: searchParams.get("channel") || undefined,
      startDate: searchParams.get("startDate") || undefined,
      endDate: searchParams.get("endDate") || undefined,
    };

    // Validate query parameters
    const validation = AnalyticsQuerySchema.safeParse(queryParams);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    // Parse dates if provided
    const filters = {
      agentId: validation.data.agentId,
      channel: validation.data.channel,
      startDate: validation.data.startDate
        ? new Date(validation.data.startDate)
        : undefined,
      endDate: validation.data.endDate
        ? new Date(validation.data.endDate)
        : undefined,
    };

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    const analytics = await AIAgentAnalyticsService.getAgentAnalytics(
      user.tenantId,
      filters,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(analytics, {
      status: 200,
      headers: {
        // Cache for 1 minute, allow stale for 2 minutes
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error fetching analytics:", error);

    // Handle specific error types
    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Unknown error
    return NextResponse.json(
      { error: "Failed to fetch analytics" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export handler with rate limiting
 * General preset: 60 requests/minute
 */
export const GET = withRateLimit(getAnalyticsHandler, RateLimitPresets.general);
