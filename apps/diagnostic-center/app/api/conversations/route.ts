import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  ConversationService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

/**
 * GET /api/conversations
 *
 * Description: List conversations with filters and pagination
 *
 * Authentication: Required
 * Authorization: Tenant users
 *
 * Request:
 * - Query: agentId, channel, status, search, page, limit
 *
 * Response:
 * - 200: Conversations with pagination metadata
 * - 401: Unauthorized
 * - 500: Server error
 *
 * Rate Limit: 60 requests per minute
 */
async function getConversationsHandler(
  request: NextRequest,
): Promise<NextResponse> {
  try {
    // Authentication
    const user = await getCurrentUser();
    if (!user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Extract query parameters
    const { searchParams } = new URL(request.url);
    const agentId = searchParams.get("agentId") || undefined;
    const channel = searchParams.get("channel") || undefined;
    const status = searchParams.get("status") || undefined;
    const search = searchParams.get("search") || undefined;
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");

    // Call service layer
    const result = await ConversationService.getConversations(user.tenantId, {
      agentId,
      channel,
      status,
      search,
      page,
      limit,
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("[API] Error fetching conversations:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch conversations" },
      { status: 500 },
    );
  }
}

// Export with rate limiting
export const GET = withRateLimit(
  getConversationsHandler,
  RateLimitPresets.general,
);
