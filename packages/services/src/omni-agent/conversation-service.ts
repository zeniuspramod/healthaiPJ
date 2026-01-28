import { getDiagnosticTenantContext } from "@healthai/database";
import type { DiagnosticTypes } from "@healthai/database";

/**
 * Input types for Conversation operations
 */
export type CreateConversationInput = {
  channel: string; // 'voice', 'chat', 'whatsapp', 'email', 'sms'
  channelId?: string; // External ID (callSid, chatId, etc.)
  direction: "inbound" | "outbound";
  agentId?: string;
  campaignId?: string;
  userId?: string;
  contactPhone?: string;
  contactEmail?: string;
  contactName?: string;
  provider?: string; // For voice: 'deepgram', 'openai-realtime'
  providerId?: string; // Integration ID
  metadata?: Record<string, any>;
};

export type AddMessageInput = {
  role: "user" | "agent" | "system";
  content: string;
  contentType?: string; // 'text', 'audio', 'image', 'file'
  channel: string;
  channelData?: Record<string, any>;
  toolCalls?: Record<string, any>;
  toolResults?: Record<string, any>;
  metadata?: Record<string, any>;
};

export type CompleteConversationInput = {
  status: "completed" | "abandoned" | "transferred";
  outcome?: Record<string, any>;
  sentiment?: "positive" | "neutral" | "negative";
  summary?: string;
  duration?: number;
};

export type ConversationFilters = {
  agentId?: string;
  channel?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
};

/**
 * ConversationService - Manages conversations across all channels
 *
 * Handles conversation lifecycle: creation, message logging, completion
 * Works for voice, chat, whatsapp, email, and other channels
 */
export class ConversationService {
  /**
   * Get conversations with filters and pagination
   *
   * @param tenantId - Tenant identifier
   * @param filters - Filter options including pagination
   * @returns Conversations with pagination metadata
   */
  static async getConversations(
    tenantId: string,
    filters: ConversationFilters = {},
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const { agentId, channel, status, search, page = 1, limit = 20 } = filters;

    // Build where clause
    const where: any = { tenantId };

    if (agentId) {
      where.agentId = agentId;
    }

    if (channel) {
      where.channel = channel;
    }

    if (status) {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { contactName: { contains: search, mode: "insensitive" } },
        { contactPhone: { contains: search } },
        { contactEmail: { contains: search, mode: "insensitive" } },
      ];
    }

    // Get total count
    const total = await db.conversation.count({ where });

    // Get conversations
    const conversations = await db.conversation.findMany({
      where,
      include: {
        agent: {
          select: {
            id: true,
            name: true,
            agentType: true,
          },
        },
        _count: {
          select: {
            messages: true,
          },
        },
      },
      orderBy: {
        startedAt: "desc",
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      conversations,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Create a new conversation
   */
  static async createConversation(
    tenantId: string,
    data: CreateConversationInput,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const conversation = await db.conversation.create({
      data: {
        tenantId,
        channel: data.channel,
        channelId: data.channelId,
        direction: data.direction,
        agentId: data.agentId,
        campaignId: data.campaignId,
        userId: data.userId,
        contactPhone: data.contactPhone,
        contactEmail: data.contactEmail,
        contactName: data.contactName,
        provider: data.provider,
        providerId: data.providerId,
        status: "active",
        messageCount: 0,
        metadata: data.metadata || {},
        startedAt: new Date(),
      },
    });

    return conversation;
  }

  /**
   * Add a message to conversation
   */
  static async addMessage(
    tenantId: string,
    conversationId: string,
    data: AddMessageInput,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify conversation exists and belongs to tenant
    const conversation = await db.conversation.findUnique({
      where: { id: conversationId },
    });

    if (!conversation || conversation.tenantId !== tenantId) {
      throw new Error(`Conversation not found: ${conversationId}`);
    }

    // Create message
    const message = await db.conversationMessage.create({
      data: {
        conversationId,
        role: data.role,
        content: data.content,
        contentType: data.contentType || "text",
        channel: data.channel,
        channelData: data.channelData,
        toolCalls: data.toolCalls,
        toolResults: data.toolResults,
        metadata: data.metadata,
        createdAt: new Date(),
      },
    });

    // Increment message count
    await db.conversation.update({
      where: { id: conversationId },
      data: {
        messageCount: {
          increment: 1,
        },
      },
    });

    return message;
  }

  /**
   * Get conversation history (all messages)
   */
  static async getConversationHistory(
    tenantId: string,
    conversationId: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const conversation = await db.conversation.findUnique({
      where: { id: conversationId },
      include: {
        messages: {
          orderBy: {
            createdAt: "asc",
          },
        },
        agent: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
      },
    });

    if (!conversation || conversation.tenantId !== tenantId) {
      throw new Error(`Conversation not found: ${conversationId}`);
    }

    return conversation;
  }

  /**
   * Complete a conversation
   */
  static async completeConversation(
    tenantId: string,
    conversationId: string,
    data: CompleteConversationInput,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    // Verify conversation exists and belongs to tenant
    const existing = await db.conversation.findUnique({
      where: { id: conversationId },
    });

    if (!existing || existing.tenantId !== tenantId) {
      throw new Error(`Conversation not found: ${conversationId}`);
    }

    // Update conversation
    const conversation = await db.conversation.update({
      where: { id: conversationId },
      data: {
        status: data.status,
        outcome: data.outcome,
        sentiment: data.sentiment,
        summary: data.summary,
        duration: data.duration,
        completedAt: new Date(),
      },
    });

    return conversation;
  }

  /**
   * Update agent assignment (for handoffs)
   */
  static async updateAgent(
    tenantId: string,
    conversationId: string,
    newAgentId: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const conversation = await db.conversation.findUnique({
      where: { id: conversationId },
    });

    if (!conversation || conversation.tenantId !== tenantId) {
      throw new Error(`Conversation not found: ${conversationId}`);
    }

    // Build agent path (track handoffs)
    const agentPath = (conversation.agentPath as string[]) || [];
    if (conversation.agentId) {
      agentPath.push(conversation.agentId);
    }
    agentPath.push(newAgentId);

    // Update conversation
    const updated = await db.conversation.update({
      where: { id: conversationId },
      data: {
        agentId: newAgentId,
        agentPath: agentPath,
      },
    });

    return updated;
  }

  /**
   * Find active conversation by contact info
   * Useful for resuming conversations across channels
   */
  static async findActiveConversation(
    tenantId: string,
    contactPhone?: string,
    contactEmail?: string,
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const where: any = {
      tenantId,
      status: "active",
    };

    if (contactPhone) {
      where.contactPhone = contactPhone;
    } else if (contactEmail) {
      where.contactEmail = contactEmail;
    } else {
      return null;
    }

    const conversation = await db.conversation.findFirst({
      where,
      orderBy: {
        startedAt: "desc",
      },
      include: {
        messages: {
          orderBy: {
            createdAt: "asc",
          },
          take: 50, // Last 50 messages
        },
      },
    });

    return conversation;
  }

  /**
   * Get conversation analytics for tenant
   */
  static async getAnalytics(
    tenantId: string,
    filters?: {
      channel?: string;
      startDate?: Date;
      endDate?: Date;
    },
  ) {
    const { db } = await getDiagnosticTenantContext(tenantId);

    const where: any = { tenantId };

    if (filters?.channel) {
      where.channel = filters.channel;
    }

    if (filters?.startDate || filters?.endDate) {
      where.startedAt = {};
      if (filters.startDate) {
        where.startedAt.gte = filters.startDate;
      }
      if (filters.endDate) {
        where.startedAt.lte = filters.endDate;
      }
    }

    const [total, completed, abandoned, avgDuration, byChannel, bySentiment] =
      await Promise.all([
        db.conversation.count({ where }),
        db.conversation.count({ where: { ...where, status: "completed" } }),
        db.conversation.count({ where: { ...where, status: "abandoned" } }),
        db.conversation.aggregate({
          where: { ...where, duration: { not: null } },
          _avg: { duration: true },
        }),
        db.conversation.groupBy({
          by: ["channel"],
          where,
          _count: true,
        }),
        db.conversation.groupBy({
          by: ["sentiment"],
          where: { ...where, sentiment: { not: null } },
          _count: true,
        }),
      ]);

    return {
      total,
      completed,
      abandoned,
      avgDuration: avgDuration._avg.duration || 0,
      byChannel,
      bySentiment,
    };
  }
}
