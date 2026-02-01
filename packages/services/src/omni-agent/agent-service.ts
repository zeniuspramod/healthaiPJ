import { getDiagnosticTenantContext } from "@healthai/database";
import { DiagnosticTypes } from "@healthai/database";

/**
 * Input types for Agent operations
 */
export type CreateAgentInput = {
  name: string;
  slug: string;
  description?: string;
  agentType: "master" | "specialized" | "outbound";
  channels: string[];
  voiceConfig?: Record<string, any> | null;
  chatConfig?: Record<string, any> | null;
  whatsappConfig?: Record<string, any> | null;
  emailConfig?: Record<string, any> | null;
  llmConfig?: {
    provider: "openai" | "anthropic";
    integrationId: string;
    model: string;
    temperature?: number;
    maxTokens?: number;
  } | null;
  systemPrompt: string;
  allowedTools?: string[];
  isRouter?: boolean;
  routingRules?: Record<string, any> | null;
  maxTurns?: number;
  fallbackMessage?: string;
  isOutbound?: boolean;
  priority?: number;
};

export type UpdateAgentInput = Partial<CreateAgentInput>;

/**
 * Helper function to convert null to Prisma.JsonNull for JSON fields
 * Prisma requires JsonNull instead of TypeScript's null for JSON fields
 */
function toJsonValue<T>(
  value: T | null | undefined,
): T | typeof DiagnosticTypes.Prisma.JsonNull | undefined {
  if (value === null) return DiagnosticTypes.Prisma.JsonNull;
  return value;
}

/**
 * AgentService - Manages omni-channel agents
 *
 * Handles CRUD operations for agents that work across multiple channels
 * (voice, chat, whatsapp, email, sms)
 */
export class AgentService {
  /**
   * Get all agents for a tenant
   * Optionally filter by channel
   */
  static async getAgents(tenantId: string, channel?: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const where: any = {
      tenantId,
      // Removed hardcoded isActive: true to allow API to filter
    };

    // Filter by channel if specified
    if (channel) {
      where.channels = {
        has: channel,
      };
    }

    const agents = await db.agent.findMany({
      where,
      include: {
        handoffs: {
          where: { isActive: true },
          include: {
            toAgent: {
              select: {
                id: true,
                name: true,
                slug: true,
              },
            },
          },
        },
      },
      orderBy: {
        priority: "desc",
      },
    });

    return agents;
  }

  /**
   * Get master router agent for a tenant
   * Master agent handles initial routing and intent classification
   */
  static async getMasterAgent(tenantId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const agent = await db.agent.findFirst({
      where: {
        tenantId,
        isRouter: true,
        isActive: true,
      },
      include: {
        handoffs: {
          where: { isActive: true },
          include: {
            toAgent: true,
          },
          orderBy: {
            priority: "desc",
          },
        },
      },
    });

    if (!agent) {
      throw new Error(`No master agent configured for tenant ${tenantId}`);
    }

    return agent;
  }

  /**
   * Get agent by slug
   */
  static async getAgentBySlug(tenantId: string, slug: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const agent = await db.agent.findUnique({
      where: {
        tenantId_slug: {
          tenantId,
          slug,
        },
      },
      include: {
        handoffs: {
          where: { isActive: true },
        },
      },
    });

    if (!agent) {
      throw new Error(`Agent not found: ${slug}`);
    }

    return agent;
  }

  /**
   * Get agent by ID
   */
  static async getAgentById(tenantId: string, agentId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const agent = await db.agent.findUnique({
      where: { id: agentId },
      include: {
        handoffs: true,
      },
    });

    if (!agent || agent.tenantId !== tenantId) {
      throw new Error(`Agent not found: ${agentId}`);
    }

    return agent;
  }

  /**
   * Create a new agent
   */
  static async createAgent(tenantId: string, data: CreateAgentInput) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Validate slug uniqueness
    const existing = await db.agent.findUnique({
      where: {
        tenantId_slug: {
          tenantId,
          slug: data.slug,
        },
      },
    });

    if (existing) {
      throw new Error(`Agent with slug '${data.slug}' already exists`);
    }

    // Create agent
    const agent = await db.agent.create({
      data: {
        tenantId,
        name: data.name,
        slug: data.slug,
        description: data.description,
        agentType: data.agentType,
        channels: data.channels,
        voiceConfig: toJsonValue(data.voiceConfig),
        chatConfig: toJsonValue(data.chatConfig),
        whatsappConfig: toJsonValue(data.whatsappConfig),
        emailConfig: toJsonValue(data.emailConfig),
        llmConfig: toJsonValue(data.llmConfig),
        systemPrompt: data.systemPrompt,
        allowedTools: data.allowedTools || [],
        // Automatically set isRouter to true for master agents
        isRouter:
          data.isRouter !== undefined
            ? data.isRouter
            : data.agentType === "master",
        routingRules: toJsonValue(data.routingRules),
        maxTurns: data.maxTurns || 50,
        fallbackMessage: data.fallbackMessage,
        isOutbound: data.isOutbound || false,
        isActive: true,
        priority: data.priority || 0,
      },
    });

    return agent;
  }

  /**
   * Update an existing agent
   */
  static async updateAgent(
    tenantId: string,
    agentId: string,
    data: UpdateAgentInput,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify agent belongs to tenant
    const existing = await db.agent.findUnique({
      where: { id: agentId },
    });

    if (!existing || existing.tenantId !== tenantId) {
      throw new Error(`Agent not found: ${agentId}`);
    }

    // If updating slug, check uniqueness
    if (data.slug && data.slug !== existing.slug) {
      const slugExists = await db.agent.findUnique({
        where: {
          tenantId_slug: {
            tenantId,
            slug: data.slug,
          },
        },
      });

      if (slugExists) {
        throw new Error(`Agent with slug '${data.slug}' already exists`);
      }
    }

    // Update agent - convert null to Prisma.JsonNull for JSON fields
    const updateData: any = { ...data };
    if ("voiceConfig" in updateData)
      updateData.voiceConfig = toJsonValue(updateData.voiceConfig);
    if ("chatConfig" in updateData)
      updateData.chatConfig = toJsonValue(updateData.chatConfig);
    if ("whatsappConfig" in updateData)
      updateData.whatsappConfig = toJsonValue(updateData.whatsappConfig);
    if ("emailConfig" in updateData)
      updateData.emailConfig = toJsonValue(updateData.emailConfig);
    if ("llmConfig" in updateData)
      updateData.llmConfig = toJsonValue(updateData.llmConfig);
    if ("routingRules" in updateData)
      updateData.routingRules = toJsonValue(updateData.routingRules);

    // Automatically set isRouter to true when changing agentType to 'master'
    if (data.agentType === "master" && data.isRouter === undefined) {
      updateData.isRouter = true;
    }

    const agent = await db.agent.update({
      where: { id: agentId },
      data: {
        ...updateData,
        updatedAt: new Date(),
      },
    });

    return agent;
  }

  /**
   * Delete an agent (soft delete by setting isActive = false)
   */
  static async deleteAgent(tenantId: string, agentId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify agent belongs to tenant
    const existing = await db.agent.findUnique({
      where: { id: agentId },
    });

    if (!existing || existing.tenantId !== tenantId) {
      throw new Error(`Agent not found: ${agentId}`);
    }

    // Soft delete
    const agent = await db.agent.update({
      where: { id: agentId },
      data: {
        isActive: false,
        updatedAt: new Date(),
      },
    });

    return agent;
  }

  /**
   * Get handoff rules for an agent
   */
  static async getHandoffRules(tenantId: string, agentId: string) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const handoffs = await db.agentHandoff.findMany({
      where: {
        tenantId,
        fromAgentId: agentId,
        isActive: true,
      },
      include: {
        toAgent: {
          select: {
            id: true,
            name: true,
            slug: true,
            agentType: true,
          },
        },
      },
      orderBy: {
        priority: "desc",
      },
    });

    return handoffs;
  }

  /**
   * Create a handoff rule between two agents
   */
  static async createHandoff(
    tenantId: string,
    data: {
      fromAgentId: string;
      toAgentId: string;
      intent?: string;
      keywords: string[];
      confidence?: number;
      handoffMessage?: string;
      returnToMaster?: boolean;
      priority?: number;
    },
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify both agents exist and belong to tenant
    const [fromAgent, toAgent] = await Promise.all([
      db.agent.findUnique({ where: { id: data.fromAgentId } }),
      db.agent.findUnique({ where: { id: data.toAgentId } }),
    ]);

    if (!fromAgent || fromAgent.tenantId !== tenantId) {
      throw new Error(`From agent not found: ${data.fromAgentId}`);
    }

    if (!toAgent || toAgent.tenantId !== tenantId) {
      throw new Error(`To agent not found: ${data.toAgentId}`);
    }

    // Create handoff
    const handoff = await db.agentHandoff.create({
      data: {
        tenantId,
        fromAgentId: data.fromAgentId,
        toAgentId: data.toAgentId,
        intent: data.intent,
        keywords: data.keywords,
        confidence: data.confidence || 0.7,
        handoffMessage: data.handoffMessage,
        returnToMaster: data.returnToMaster ?? true,
        isActive: true,
        priority: data.priority || 0,
      },
    });

    return handoff;
  }

  /**
   * Update a handoff rule
   */
  static async updateHandoff(
    tenantId: string,
    agentId: string,
    handoffId: string,
    data: {
      toAgentId?: string;
      intent?: string;
      keywords?: string[];
      confidence?: number;
      handoffMessage?: string;
      returnToMaster?: boolean;
      priority?: number;
    },
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify handoff exists and belongs to this agent and tenant
    const existing = await db.agentHandoff.findUnique({
      where: { id: handoffId },
    });

    if (
      !existing ||
      existing.fromAgentId !== agentId ||
      existing.tenantId !== tenantId
    ) {
      throw new Error(`Handoff not found: ${handoffId}`);
    }

    // If updating toAgentId, verify target agent exists
    if (data.toAgentId) {
      const toAgent = await db.agent.findUnique({
        where: { id: data.toAgentId },
      });

      if (!toAgent || toAgent.tenantId !== tenantId) {
        throw new Error(`Target agent not found: ${data.toAgentId}`);
      }
    }

    // Update handoff
    const handoff = await db.agentHandoff.update({
      where: { id: handoffId },
      data: {
        ...data,
        updatedAt: new Date(),
      },
      include: {
        toAgent: {
          select: {
            id: true,
            name: true,
            agentType: true,
          },
        },
      },
    });

    return handoff;
  }

  /**
   * Delete a handoff rule (soft delete)
   */
  static async deleteHandoff(
    tenantId: string,
    agentId: string,
    handoffId: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify handoff exists and belongs to this agent and tenant
    const existing = await db.agentHandoff.findUnique({
      where: { id: handoffId },
    });

    if (
      !existing ||
      existing.fromAgentId !== agentId ||
      existing.tenantId !== tenantId
    ) {
      throw new Error(`Handoff not found: ${handoffId}`);
    }

    // Soft delete by setting isActive to false
    await db.agentHandoff.update({
      where: { id: handoffId },
      data: {
        isActive: false,
        updatedAt: new Date(),
      },
    });

    return { success: true };
  }
}
