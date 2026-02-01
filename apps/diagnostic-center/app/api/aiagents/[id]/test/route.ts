import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  AgentService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * Request validation schema for testing agent
 */
const TestAgentSchema = z.object({
  message: z.string().min(1, "Message is required"),
  history: z.array(z.any()).optional(),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

type RouteContext = {
  params: Promise<{ id: string }>;
};

type TestAgentData = z.infer<typeof TestAgentSchema>;

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * POST /api/aiagents/[id]/test
 *
 * Description: Test agent with mock orchestrator
 *
 * Authentication: Required
 * Authorization: Any authenticated user with tenantId
 *
 * Request Body:
 * - message: Test message to send to agent (required)
 * - history: Conversation history (optional)
 *
 * Response:
 * - 200: { result: TestResult }
 * - 400: Validation error
 * - 401: Unauthorized
 * - 404: Agent not found
 * - 500: Internal server error
 *
 * Note: This endpoint is currently incomplete and requires MockOrchestrator implementation
 *
 * Rate Limit: 60 requests/minute
 */
async function testAgentHandler(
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
    const { id } = await context.params;
    const body = await request.json();

    // Validate request body
    const validation = TestAgentSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    const { message, history } = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    // Get agent with handoff rules
    const agent = await AgentService.getAgentById(user.tenantId, id);

    if (!agent) {
      return NextResponse.json({ error: "Agent not found" }, { status: 404 });
    }

    // TODO: Implement MockOrchestrator
    // const orchestrator = new MockOrchestrator(agent)
    // if (history) {
    //   orchestrator.restoreHistory(history)
    // }
    // const result = await orchestrator.handleTestMessage(message)

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(
      {
        error: "Test endpoint not fully implemented",
        message: "MockOrchestrator implementation required",
        agent: { id: agent.id, name: agent.name },
      },
      { status: 501 },
    );
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Test error:", error);

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json({ error: "Agent not found" }, { status: 404 });
      }

      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ error: "Test failed" }, { status: 500 });
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

/**
 * Export handler with rate limiting
 * General preset: 60 requests/minute
 */
export const POST = withRateLimit(testAgentHandler, RateLimitPresets.general);
