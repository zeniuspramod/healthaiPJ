import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { getDiagnosticTenantContext } from '@healthai/database'

// GET /api/conversations - List conversations with filters
export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const agentId = searchParams.get('agentId') || undefined
        const channel = searchParams.get('channel') || undefined
        const status = searchParams.get('status') || undefined
        const search = searchParams.get('search') || undefined
        const page = parseInt(searchParams.get('page') || '1')
        const limit = parseInt(searchParams.get('limit') || '20')

        // Get database context
        const { db } = await getDiagnosticTenantContext(user.tenantId)

        // Build where clause
        const where: any = {
            tenantId: user.tenantId
        }

        if (agentId) {
            where.agentId = agentId
        }

        if (channel) {
            where.channel = channel
        }

        if (status) {
            where.status = status
        }

        if (search) {
            where.OR = [
                { contactName: { contains: search, mode: 'insensitive' } },
                { contactPhone: { contains: search } },
                { contactEmail: { contains: search, mode: 'insensitive' } }
            ]
        }

        // Get total count
        const total = await db.conversation.count({ where })

        // Get conversations
        const conversations = await db.conversation.findMany({
            where,
            include: {
                agent: {
                    select: {
                        id: true,
                        name: true,
                        agentType: true
                    }
                },
                _count: {
                    select: {
                        messages: true
                    }
                }
            },
            orderBy: {
                startedAt: 'desc'
            },
            skip: (page - 1) * limit,
            take: limit
        })

        return NextResponse.json({
            conversations,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        })
    } catch (error: any) {
        console.error('[API] Error fetching conversations:', error)
        return NextResponse.json(
            { error: error.message || 'Failed to fetch conversations' },
            { status: 500 }
        )
    }
}
