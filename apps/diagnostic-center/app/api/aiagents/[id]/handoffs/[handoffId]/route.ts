import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  AgentService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

export const dynamic = "force-dynamic";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * Request validation schema for updating handoff rule
 */
const UpdateHandoffSchema = z.object({
  toAgentId: z.string().optional(),
  intent: z.string().optional(),
  keywords: z.array(z.string()).optional(),
  confidence: z.number().min(0).max(1).optional(),
  handoffMessage: z.string().optional(),
  returnToMaster: z.boolean().optional(),
  priority: z.number().optional(),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

type RouteContext = {
  params: Promise<{ id: string; handoffId: string }>;
};

type UpdateHandoffData = z.infer<typeof UpdateHandoffSchema>;

// ============================================================================
// SECTION 3: HANDLER FUNCTIONS (Required)
// ============================================================================

/**
 * PATCH /api/aiagents/[id]/handoffs/[handoffId]
 *
 * Description: Update a handoff rule for an AI agent
 *
 * Authentication: Required
 * Authorization: Any authenticated user with tenantId
 *
 * URL Parameters:
 * - id: Agent identifier
 * - handoffId: Handoff rule identifier
 *
 * Request Body:
 * - toAgentId: Target agent ID (optional)
 * - intent: Intent pattern (optional)
 * - keywords: Trigger keywords (optional)
 * - confidence: Confidence threshold 0-1 (optional)
 * - handoffMessage: Message to display (optional)
 * - returnToMaster: Return to master after handoff (optional)
 * - priority: Handoff priority (optional)
 *
 * Response:
 * - 200: { handoff: Handoff }
 * - 400: Validation error
 * - 401: Unauthorized
 * - 404: Handoff not found
 * - 500: Internal server error
 *
 * Rate Limit: 60 requests/minute
 */
async function updateHandoffHandler(
  request: NextRequest,
  context: RouteContext,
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
    const { id: agentId, handoffId } = await context.params;
    const body = await request.json();

    // Validate request body
    const validation = UpdateHandoffSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    const data = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    const handoff = await AgentService.updateHandoff(
      user.tenantId,
      agentId,
      handoffId,
      data,
    );

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json({ handoff }, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error updating handoff:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.errors },
        { status: 400 },
      );
    }

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Handoff not found" },
          { status: 404 },
        );
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to update handoff" },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/aiagents/[id]/handoffs/[handoffId]
 *
 * Description: Delete a handoff rule for an AI agent
 *
 * Authentication: Required
 * Authorization: Any authenticated user with tenantId
 *
 * URL Parameters:
 * - id: Agent identifier
 * - handoffId: Handoff rule identifier
 *
 * Response:
 * - 200: { success: true }
 * - 401: Unauthorized
 * - 404: Handoff not found
 * - 500: Internal server error
 *
 * Rate Limit: 60 requests/minute
 */
async function deleteHandoffHandler(
  _request: NextRequest,
  context: RouteContext,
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
    const { id: agentId, handoffId } = await context.params;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    await AgentService.deleteHandoff(user.tenantId, agentId, handoffId);

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json({ success: true }, { status: 200 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error deleting handoff:", error);

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json(
          { error: "Handoff not found" },
          { status: 404 },
        );
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to delete handoff" },
      { status: 500 },
    );
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export handlers with rate limiting
 * General preset: 60 requests/minute
 */
export const PATCH = withRateLimit(
  updateHandoffHandler,
  RateLimitPresets.general,
);
export const DELETE = withRateLimit(
  deleteHandoffHandler,
  RateLimitPresets.general,
);
