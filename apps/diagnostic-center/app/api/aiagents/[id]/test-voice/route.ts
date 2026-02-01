import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  AgentService,
  VoiceProviderService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { createClient } from "@deepgram/sdk";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

// No validation schemas needed - WebSocket endpoint

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

type RouteContext = {
  params: Promise<{ id: string }>;
};

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * GET /api/aiagents/[id]/test-voice
 *
 * Description: Browser-based voice testing endpoint
 * Connects browser directly to voice provider (Deepgram/OpenAI) without Twilio
 *
 * Authentication: Required
 * Authorization: Any authenticated user with tenantId
 *
 * URL Parameters:
 * - id: Agent identifier
 *
 * Response:
 * - 200: WebSocket endpoint ready
 * - 400: Missing configuration or unsupported provider
 * - 401: Unauthorized
 * - 404: Agent not found
 * - 500: Internal server error
 *
 * Note: Currently only supports Deepgram provider
 * TODO: Add OpenAI Realtime and Exotel support
 *
 * Rate Limit: 60 requests/minute
 */
async function testVoiceHandler(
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
    const { id: agentId } = await context.params;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    // Load agent
    const agent = await AgentService.getAgentById(user.tenantId, agentId);

    if (!agent) {
      return NextResponse.json({ error: "Agent not found" }, { status: 404 });
    }

    // Get voice provider for this agent
    const voiceProvider = await VoiceProviderService.getProviderForAgent(
      user.tenantId,
      agent,
    );

    if (!voiceProvider) {
      return NextResponse.json(
        { error: "No voice provider configured" },
        { status: 400 },
      );
    }

    // For now, we'll implement Deepgram
    // TODO: Add OpenAI Realtime and Exotel support
    if (voiceProvider.getProviderName() !== "deepgram") {
      return NextResponse.json(
        { error: "Only Deepgram is currently supported for voice testing" },
        { status: 400 },
      );
    }

    // Get Deepgram API key
    const apiKey = (voiceProvider as any).getApiKey();

    // Create Deepgram client
    const deepgram = createClient(apiKey);

    // Get voice config
    const voiceConfig = (agent.voiceConfig as Record<string, any>) || {};

    // Connect to Deepgram Agent API
    const dgConnection = deepgram.speak.live({
      model: "aura-asteria-en", // Default model
      encoding: "linear16",
      sample_rate: 24000,
    });

    // Handle Deepgram events
    dgConnection.on("open", () => {
      // Connection opened
    });

    dgConnection.on("close", () => {
      // Connection closed
    });

    dgConnection.on("error", (error) => {
      console.error("[VoiceTest] Deepgram error:", error);
    });

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    // Return success response
    // The actual WebSocket upgrade happens in server.ts
    return NextResponse.json(
      { message: "WebSocket endpoint ready" },
      {
        status: 200,
        headers: {
          "X-Agent-Id": agentId,
          "X-Tenant-Id": user.tenantId,
          "X-Provider": voiceProvider.getProviderName(),
        },
      },
    );
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[VoiceTest] Error:", error);

    if (error instanceof Error) {
      if (error.message.includes("not found")) {
        return NextResponse.json({ error: "Agent not found" }, { status: 404 });
      }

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

/**
 * Export handler with rate limiting
 * General preset: 60 requests/minute
 */
export const GET = withRateLimit(testVoiceHandler, RateLimitPresets.general);
