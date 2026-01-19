import { NextRequest, NextResponse } from 'next/server'
import { AgentService, withRateLimit, RateLimitPresets } from '@healthai/services'
import { getCurrentUser } from '@/lib/auth'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

type RouteContext = {
    params: Promise<{ id: string }>
}

// GET /api/agents/[id]/handoffs - Get handoff rules for agent
async function getHandoffsHandler(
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
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Failed to fetch handoffs'
        return NextResponse.json(
            { error: errorMessage },
            { status: 500 }
        )
    }
}

// POST /api/agents/[id]/handoffs - Create handoff rule
async function createHandoffHandler(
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
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: 'Validation error', details: error.errors },
                { status: 400 }
            )
        }

        const errorMessage = error instanceof Error ? error.message : 'Failed to create handoff'
        return NextResponse.json(
            { error: errorMessage },
            { status: 500 }
        )
    }
}

export const GET = withRateLimit(getHandoffsHandler, RateLimitPresets.general)
export const POST = withRateLimit(createHandoffHandler, RateLimitPresets.general)
