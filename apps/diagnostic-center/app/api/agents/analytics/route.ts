import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { ConversationService } from '@healthai/services'
import { getDiagnosticTenantContext } from '@healthai/database'

// GET /api/agents/analytics - Get agent performance analytics
export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const agentId = searchParams.get('agentId') || undefined
        const channel = searchParams.get('channel') || undefined
        const startDate = searchParams.get('startDate')
            ? new Date(searchParams.get('startDate')!)
            : undefined
        const endDate = searchParams.get('endDate')
            ? new Date(searchParams.get('endDate')!)
            : undefined

        // Get overall conversation analytics using ConversationService
        const conversationAnalytics = await ConversationService.getAnalytics(
            user.tenantId,
            { channel, startDate, endDate }
        )

        // Get per-agent statistics
        const { db } = await getDiagnosticTenantContext(user.tenantId)

        const where: any = { tenantId: user.tenantId }
        if (agentId) where.agentId = agentId
        if (channel) where.channel = channel
        if (startDate || endDate) {
            where.startedAt = {}
            if (startDate) where.startedAt.gte = startDate
            if (endDate) where.startedAt.lte = endDate
        }

        // Agent-specific metrics
        const agentStats = await db.conversation.groupBy({
            by: ['agentId'],
            where: { ...where, agentId: { not: null } },
            _count: true,
            _avg: {
                duration: true,
                messageCount: true
            }
        })

        // Get agent details
        const agentIds = agentStats.map(s => s.agentId).filter(Boolean) as string[]
        const agents = await db.agent.findMany({
            where: { id: { in: agentIds } },
            select: { id: true, name: true, agentType: true }
        })

        // Combine agent stats with agent details
        const agentMetrics = agentStats.map(stat => {
            const agent = agents.find(a => a.id === stat.agentId)
            return {
                agentId: stat.agentId,
                agentName: agent?.name || 'Unknown',
                agentType: agent?.agentType || 'unknown',
                conversationCount: stat._count,
                avgDuration: Math.round(stat._avg.duration || 0),
                avgMessages: Math.round(stat._avg.messageCount || 0)
            }
        })

        // Handoff analytics
        const handoffStats = await db.conversation.count({
            where: {
                ...where,
                agentPath: { not: null }
            }
        })

        // Tool usage analytics (from conversation messages)
        const toolUsage = await db.conversationMessage.groupBy({
            by: ['conversationId'],
            where: {
                conversation: where,
                toolCalls: { not: null }
            },
            _count: true
        })

        return NextResponse.json({
            overview: {
                totalConversations: conversationAnalytics.total,
                completedConversations: conversationAnalytics.completed,
                abandonedConversations: conversationAnalytics.abandoned,
                avgDuration: Math.round(conversationAnalytics.avgDuration),
                completionRate: conversationAnalytics.total > 0
                    ? ((conversationAnalytics.completed / conversationAnalytics.total) * 100).toFixed(1)
                    : '0',
                handoffRate: conversationAnalytics.total > 0
                    ? ((handoffStats / conversationAnalytics.total) * 100).toFixed(1)
                    : '0'
            },
            byChannel: conversationAnalytics.byChannel,
            bySentiment: conversationAnalytics.bySentiment,
            agentMetrics,
            toolUsageCount: toolUsage.length
        })
    } catch (error: any) {
        console.error('[API] Error fetching analytics:', error)
        return NextResponse.json(
            { error: error.message || 'Failed to fetch analytics' },
            { status: 500 }
        )
    }
}
