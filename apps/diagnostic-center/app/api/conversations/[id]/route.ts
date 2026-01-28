import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  ConversationService,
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
 * GET /api/conversations/[id]
 *
 * Description: Get conversation details with messages
 *
 * Authentication: Required
 * Authorization: Tenant users
 *
 * Request:
 * - Params: id (conversation ID)
 *
 * Response:
 * - 200: Conversation with messages and agent details
 * - 401: Unauthorized
 * - 404: Conversation not found
 * - 500: Server error
 *
 * Rate Limit: 60 requests per minute
 */
async function getConversationByIdHandler(
  request: NextRequest,
  context: RouteContext,
): Promise<NextResponse> {
  try {
    // Authentication
    const user = await getCurrentUser();
    if (!user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Extract URL params
    const { id } = await context.params;

    // Call service layer
    const conversation = await ConversationService.getConversationHistory(
      user.tenantId,
      id,
    );

    return NextResponse.json({ conversation });
  } catch (error: any) {
    console.error("[API] Error fetching conversation:", error);

    // Handle specific error types
    if (error.message.includes("not found")) {
      return NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 },
      );
    }

    return NextResponse.json(
      { error: error.message || "Failed to fetch conversation" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING
// ============================================================================

export const GET = withRateLimit(
  getConversationByIdHandler,
  RateLimitPresets.general,
);
