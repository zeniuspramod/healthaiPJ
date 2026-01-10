import { NextRequest, NextResponse } from 'next/server'
import { AgentService } from '@healthai/services'
import { getCurrentUser } from '@/lib/auth'
import { z } from 'zod'

type RouteContext = {
    params: Promise<{ id: string }>
}

// GET /api/agents/[id]/handoffs - Get handoff rules for agent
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

        const handoffs = await AgentService.getHandoffRules(user.tenantId, id)

        return NextResponse.json({ handoffs })
    } catch (error: any) {
        console.error('[API] Error fetching handoffs:', error)
        return NextResponse.json(
            { error: error.message || 'Failed to fetch handoffs' },
            { status: 500 }
        )
    }
}

// POST /api/agents/[id]/handoffs - Create handoff rule
export async function POST(
    request: NextRequest,
    context: RouteContext
) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id: fromAgentId } = await context.params
        const body = await request.json()

        // Validation schema
        const schema = z.object({
            toAgentId: z.string(),
            intent: z.string().optional(),
            keywords: z.array(z.string()).min(1, 'At least one keyword is required'),
            confidence: z.number().min(0).max(1).optional(),
            handoffMessage: z.string().optional(),
            returnToMaster: z.boolean().optional(),
            priority: z.number().optional()
        })

        const data = schema.parse(body)

        // Create handoff
        const handoff = await AgentService.createHandoff(user.tenantId, {
            fromAgentId,
            ...data
        })

        return NextResponse.json({ handoff }, { status: 201 })
    } catch (error: any) {
        console.error('[API] Error creating handoff:', error)

        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: 'Validation error', details: error.errors },
                { status: 400 }
            )
        }

        return NextResponse.json(
            { error: error.message || 'Failed to create handoff' },
            { status: 500 }
        )
    }
}
