import { NextRequest, NextResponse } from "next/server";
import {
  AgentService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { getCurrentUser } from "@/lib/auth";
import { z } from "zod";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

/**
 * Query parameter validation schema for listing agents
 */
const ListAgentsQuerySchema = z.object({
  channel: z.string().optional(),
  type: z.enum(["master", "specialized", "outbound", "all"]).optional(),
  status: z.enum(["active", "inactive", "all"]).optional(),
});

/**
 * Request validation schema for creating agents
 */
const CreateAgentSchema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z
    .string()
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens"),
  description: z.string().optional(),
  agentType: z.enum(["master", "specialized", "outbound"]),
  channels: z.array(z.string()).min(1, "At least one channel is required"),
  systemPrompt: z
    .string()
    .min(10, "System prompt must be at least 10 characters"),
  voiceConfig: z.record(z.any()).optional(),
  chatConfig: z.record(z.any()).optional(),
  whatsappConfig: z.record(z.any()).optional(),
  emailConfig: z.record(z.any()).optional(),
  llmConfig: z
    .object({
      provider: z.enum(["openai", "anthropic"]),
      integrationId: z.string(),
      model: z.string(),
      temperature: z.number().optional(),
      maxTokens: z.number().optional(),
    })
    .nullable()
    .optional(),
  allowedTools: z.array(z.string()).optional(),
  isRouter: z.boolean().optional(),
  routingRules: z.record(z.any()).optional(),
  maxTurns: z.number().optional(),
  fallbackMessage: z.string().optional(),
  isOutbound: z.boolean().optional(),
  priority: z.number().optional(),
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

type ListAgentsQuery = z.infer<typeof ListAgentsQuerySchema>;
type CreateAgentData = z.infer<typeof CreateAgentSchema>;

// ============================================================================
// SECTION 3: HANDLER FUNCTIONS (Required)
// ============================================================================

/**
 * GET /api/aiagents
 *
 * Description: List all AI agents for the current tenant
 *
 * Authentication: Required
 * Authorization: Any authenticated user with tenantId
 *
 * Query Parameters:
 * - channel: Filter by channel (voice, chat, whatsapp, email) (optional)
 * - type: Filter by agent type (master, specialized, outbound, all) (optional)
 * - status: Filter by status (active, inactive, all) (optional)
 *
 * Response:
 * - 200: { agents: Agent[] }
 * - 400: Validation error
 * - 401: Unauthorized
 * - 500: Internal server error
 *
 * Rate Limit: 60 requests/minute
 */
async function getAgentsHandler(request: NextRequest): Promise<NextResponse> {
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
      channel: searchParams.get("channel") || undefined,
      type: searchParams.get("type") || undefined,
      status: searchParams.get("status") || undefined,
    };

    // Validate query parameters
    const validation = ListAgentsQuerySchema.safeParse(queryParams);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Validation error", details: validation.error.errors },
        { status: 400 },
      );
    }

    const { channel, type, status } = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    let agents = await AgentService.getAgents(user.tenantId, channel);

    // Apply additional filters
    if (type && type !== "all") {
      agents = agents.filter((a) => a.agentType === type);
    }

    if (status === "active") {
      agents = agents.filter((a) => a.isActive);
    } else if (status === "inactive") {
      agents = agents.filter((a) => !a.isActive);
    }

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json(
      { agents },
      {
        status: 200,
        headers: {
          // Cache for 30 seconds, allow stale for 1 minute
          "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
        },
      },
    );
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error fetching agents:", error);

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to fetch agents" },
      { status: 500 },
    );
  }
}

/**
 * POST /api/aiagents
 *
 * Description: Create a new AI agent
 *
 * Authentication: Required
 * Authorization: Any authenticated user with tenantId
 *
 * Request Body:
 * - name: Agent name (required)
 * - slug: URL-friendly identifier (required)
 * - agentType: Type of agent (master, specialized, outbound) (required)
 * - channels: Array of supported channels (required)
 * - systemPrompt: Agent's system prompt (required)
 * - Additional configuration fields (optional)
 *
 * Response:
 * - 201: { agent: Agent }
 * - 400: Validation error
 * - 401: Unauthorized
 * - 500: Internal server error
 *
 * Rate Limit: 60 requests/minute
 */
async function createAgentHandler(request: NextRequest): Promise<NextResponse> {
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
    const body = await request.json();

    // Validate request body
    const validation = CreateAgentSchema.safeParse(body);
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
    const agent = await AgentService.createAgent(user.tenantId, data);

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json({ agent }, { status: 201 });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[API] Error creating agent:", error);

    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.errors },
        { status: 400 },
      );
    }

    if (error instanceof Error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(
      { error: "Failed to create agent" },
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
export const GET = withRateLimit(getAgentsHandler, RateLimitPresets.general);
export const POST = withRateLimit(createAgentHandler, RateLimitPresets.general);
