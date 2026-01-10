import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { ConversationService } from '@healthai/services'

type RouteContext = {
    params: Promise<{ id: string }>
}

// GET /api/conversations/[id] - Get conversation details with messages
export async function GET(
    request: NextRequest,
    context: RouteContext
) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await context.params

        // Use ConversationService (Platform Standards)
        const conversation = await ConversationService.getConversationHistory(
            user.tenantId,
            id
        )

        return NextResponse.json({ conversation })
    } catch (error: any) {
        console.error('[API] Error fetching conversation:', error)
        return NextResponse.json(
            { error: error.message || 'Failed to fetch conversation' },
            { status: 500 }
        )
    }
}
