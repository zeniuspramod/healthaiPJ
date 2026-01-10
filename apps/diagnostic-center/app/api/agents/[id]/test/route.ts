import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { AgentService, MockOrchestrator } from '@healthai/services'

type RouteContext = {
    params: Promise<{ id: string }>
}

// POST /api/agents/[id]/test - Test agent with mock orchestrator
export async function POST(
    request: NextRequest,
    context: RouteContext
) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await context.params
        const { message, history } = await request.json()

        if (!message || typeof message !== 'string') {
            return NextResponse.json(
                { error: 'Message is required' },
                { status: 400 }
            )
        }

        // Get agent with handoff rules
        const agent = await AgentService.getAgentById(user.tenantId, id)

        // Create mock orchestrator
        const orchestrator = new MockOrchestrator(agent)

        // Restore conversation history if provided
        if (history && Array.isArray(history)) {
            // History is already in orchestrator format
        }

        // Process test message
        const result = await orchestrator.handleTestMessage(message)

        return NextResponse.json(result)
    } catch (error: any) {
        console.error('[API] Test error:', error)
        return NextResponse.json(
            { error: error.message || 'Test failed' },
            { status: 500 }
        )
    }
}
