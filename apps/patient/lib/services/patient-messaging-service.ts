import { getDbClientForTenant } from '@/lib/db-client'
import type { Message, MessageStatus, MessageChannel } from '@/lib/types'

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface SendMessageDto {
  recipientId: string
  subject?: string
  content: string
  channel?: MessageChannel
  threadId?: string
}

export interface MessageThread {
  threadId: string
  participants: {
    id: string
    name: string
    role: string
    avatar?: string
  }[]
  lastMessage: Message
  unreadCount: number
  messages: Message[]
}

export interface MessageFilters {
  status?: MessageStatus[]
  channel?: MessageChannel[]
  startDate?: Date
  endDate?: Date
  threadId?: string
  limit?: number
  offset?: number
}

// ============================================
// SERVICE CLASS
// ============================================

export class PatientMessagingService {
  /**
   * Send a message to a healthcare provider
   * Ensures patients can only send messages to their providers
   */
  static async sendMessage(
    patientId: string,
    tenantId: string,
    userId: string,
    data: SendMessageDto
  ): Promise<Message> {
    const db = await getDbClientForTenant(tenantId)
    
    // Verify recipient is a healthcare provider in the same tenant
    const recipient = await db.user.findUnique({
      where: {
        id: data.recipientId,
        tenantId,
        isActive: true,
      }
    })

    if (!recipient) {
      throw new Error('Recipient not found')
    }

    // Ensure recipient is a healthcare provider (not another patient)
    if (recipient.role === 'patient') {
      throw new Error('Cannot send messages to other patients')
    }

    // Verify sender is the authenticated patient
    const sender = await db.user.findUnique({
      where: {
        id: userId,
        tenantId,
        patientId,
        role: 'patient',
        isActive: true,
      }
    })

    if (!sender) {
      throw new Error('Sender verification failed')
    }

    // Generate thread ID if not provided
    let threadId = data.threadId
    if (!threadId) {
      // Create thread ID based on sorted participant IDs for consistency
      const participants = [userId, data.recipientId].sort()
      threadId = `thread_${participants.join('_')}_${Date.now()}`
    }

    // Create the message
    const message = await db.message.create({
      data: {
        tenantId,
        patientId,
        senderId: userId,
        receiverId: data.recipientId,
        senderType: 'patient',
        receiverType: recipient.role,
        channel: data.channel || 'in-app',
        status: 'sent',
        subject: data.subject,
        content: data.content,
        threadId,
        sentAt: new Date(),
      }
    })

    return message as Message
  }

  /**
   * Get messages for the patient
   * Returns only messages involving the authenticated patient
   */
  static async getMyMessages(
    patientId: string,
    tenantId: string,
    userId: string,
    filters: MessageFilters = {}
  ): Promise<Message[]> {
    const db = await getDbClientForTenant(tenantId)
    
    const whereClause: any = {
      tenantId,
      patientId,
      OR: [
        { senderId: userId },
        { receiverId: userId }
      ]
    }

    // Apply status filter
    if (filters.status && filters.status.length > 0) {
      whereClause.status = {
        in: filters.status
      }
    }

    // Apply channel filter
    if (filters.channel && filters.channel.length > 0) {
      whereClause.channel = {
        in: filters.channel
      }
    }

    // Apply date filters
    if (filters.startDate || filters.endDate) {
      whereClause.sentAt = {}
      if (filters.startDate) {
        whereClause.sentAt.gte = filters.startDate
      }
      if (filters.endDate) {
        whereClause.sentAt.lte = filters.endDate
      }
    }

    // Apply thread filter
    if (filters.threadId) {
      whereClause.threadId = filters.threadId
    }

    const messages = await db.message.findMany({
      where: whereClause,
      orderBy: {
        sentAt: 'desc'
      },
      take: filters.limit || 50,
      skip: filters.offset || 0,
    })

    return messages as Message[]
  }

  /**
   * Mark a message as read
   * Only allows patients to mark their received messages as read
   */
  static async markAsRead(
    messageId: string,
    patientId: string,
    tenantId: string,
    userId: string
  ): Promise<Message> {
    const db = await getDbClientForTenant(tenantId)
    
    // Verify the message belongs to the patient and they are the recipient
    const message = await db.message.findUnique({
      where: {
        id: messageId,
        tenantId,
        patientId,
        receiverId: userId,
      }
    })

    if (!message) {
      throw new Error('Message not found or access denied')
    }

    // Update message status to read
    const updatedMessage = await db.message.update({
      where: {
        id: messageId,
      },
      data: {
        status: 'read' as MessageStatus,
        readAt: new Date(),
      }
    })

    return updatedMessage as Message
  }

  /**
   * Get conversation between patient and a healthcare provider
   * Returns messages in chronological order
   */
  static async getConversation(
    patientId: string,
    tenantId: string,
    userId: string,
    providerId: string,
    limit: number = 50,
    offset: number = 0
  ): Promise<Message[]> {
    const db = await getDbClientForTenant(tenantId)
    
    // Verify provider exists and is not a patient
    const provider = await db.user.findUnique({
      where: {
        id: providerId,
        tenantId,
        isActive: true,
      }
    })

    if (!provider || provider.role === 'patient') {
      throw new Error('Invalid provider')
    }

    const messages = await db.message.findMany({
      where: {
        tenantId,
        patientId,
        OR: [
          {
            senderId: userId,
            receiverId: providerId,
          },
          {
            senderId: providerId,
            receiverId: userId,
          }
        ]
      },
      orderBy: {
        sentAt: 'asc'
      },
      take: limit,
      skip: offset,
    })

    return messages as Message[]
  }

  /**
   * Get message threads for the patient
   * Groups messages by conversation and shows latest message
   */
  static async getMessageThreads(
    patientId: string,
    tenantId: string,
    userId: string,
    limit: number = 20
  ): Promise<MessageThread[]> {
    const db = await getDbClientForTenant(tenantId)
    
    // Get all messages for the patient
    const messages = await db.message.findMany({
      where: {
        tenantId,
        patientId,
        OR: [
          { senderId: userId },
          { receiverId: userId }
        ]
      },
      orderBy: {
        sentAt: 'desc'
      }
    })

    // Group messages by thread
    const threadMap = new Map<string, Message[]>()
    
    messages.forEach(message => {
      const threadId = message.threadId || `thread_${message.senderId}_${message.receiverId}`
      if (!threadMap.has(threadId)) {
        threadMap.set(threadId, [])
      }
      threadMap.get(threadId)!.push(message)
    })

    // Convert to MessageThread format
    const threads: MessageThread[] = []
    
    for (const [threadId, threadMessages] of threadMap.entries()) {
      if (threadMessages.length === 0) continue
      
      // Sort messages by date (newest first for last message, oldest first for thread)
      const sortedMessages = threadMessages.sort((a, b) => 
        new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime()
      )
      
      const lastMessage = sortedMessages[0]
      
      // Get unique participant IDs
      const participantIds = new Set<string>()
      threadMessages.forEach(msg => {
        participantIds.add(msg.senderId)
        participantIds.add(msg.receiverId)
      })
      
      // Get participant details
      const participants = await db.user.findMany({
        where: {
          id: {
            in: Array.from(participantIds)
          },
          tenantId,
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          role: true,
          avatar: true,
        }
      })

      // Count unread messages (messages received by the patient that are unread)
      const unreadCount = threadMessages.filter(msg => 
        msg.receiverId === userId && msg.status !== 'read'
      ).length

      threads.push({
        threadId,
        participants: participants.map(p => ({
          id: p.id,
          name: `${p.firstName} ${p.lastName}`,
          role: p.role,
          avatar: p.avatar || undefined,
        })),
        lastMessage: lastMessage as Message,
        unreadCount,
        messages: threadMessages.reverse() as Message[], // Chronological order for display
      })
    }

    // Sort threads by last message date (newest first)
    threads.sort((a, b) => 
      new Date(b.lastMessage.sentAt).getTime() - new Date(a.lastMessage.sentAt).getTime()
    )

    return threads.slice(0, limit)
  }

  /**
   * Get healthcare providers that the patient can message
   * Returns doctors, nurses, and other staff in the same tenant
   */
  static async getAvailableProviders(
    patientId: string,
    tenantId: string
  ): Promise<any[]> {
    const db = await getDbClientForTenant(tenantId)
    
    const providers = await db.user.findMany({
      where: {
        tenantId,
        role: {
          in: ['doctor', 'nurse', 'admin', 'surgeon']
        },
        isActive: true,
      },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        role: true,
        avatar: true,
      },
      orderBy: [
        { role: 'asc' },
        { firstName: 'asc' },
        { lastName: 'asc' }
      ]
    })

    return providers.map(provider => ({
      id: provider.id,
      name: `${provider.firstName} ${provider.lastName}`,
      role: provider.role,
      avatar: provider.avatar,
    }))
  }

  /**
   * Get unread message count for the patient
   * Returns count of messages received but not read
   */
  static async getUnreadCount(
    patientId: string,
    tenantId: string,
    userId: string
  ): Promise<number> {
    const db = await getDbClientForTenant(tenantId)
    
    const count = await db.message.count({
      where: {
        tenantId,
        patientId,
        receiverId: userId,
        status: {
          not: 'read'
        }
      }
    })

    return count
  }

  /**
   * Search messages by content
   * Searches in subject and content fields
   */
  static async searchMessages(
    patientId: string,
    tenantId: string,
    userId: string,
    searchTerm: string,
    limit: number = 20
  ): Promise<Message[]> {
    const db = await getDbClientForTenant(tenantId)
    
    const messages = await db.message.findMany({
      where: {
        tenantId,
        patientId,
        OR: [
          { senderId: userId },
          { receiverId: userId }
        ],
        AND: [
          {
            OR: [
              {
                subject: {
                  contains: searchTerm,
                  mode: 'insensitive'
                }
              },
              {
                content: {
                  contains: searchTerm,
                  mode: 'insensitive'
                }
              }
            ]
          }
        ]
      },
      orderBy: {
        sentAt: 'desc'
      },
      take: limit,
    })

    return messages as Message[]
  }

  /**
   * Delete a message (soft delete by updating status)
   * Only allows patients to delete their sent messages
   */
  static async deleteMessage(
    messageId: string,
    patientId: string,
    tenantId: string,
    userId: string
  ): Promise<boolean> {
    const db = await getDbClientForTenant(tenantId)
    
    // Verify the message belongs to the patient and they are the sender
    const message = await db.message.findUnique({
      where: {
        id: messageId,
        tenantId,
        patientId,
        senderId: userId,
      }
    })

    if (!message) {
      throw new Error('Message not found or access denied')
    }

    // Soft delete by updating status
    await db.message.update({
      where: {
        id: messageId,
      },
      data: {
        status: 'failed' as MessageStatus, // Use 'failed' status to indicate deleted
      }
    })

    return true
  }
}