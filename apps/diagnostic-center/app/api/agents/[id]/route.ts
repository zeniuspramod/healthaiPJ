import { NextRequest, NextResponse } from 'next/server'
import { AgentService, withRateLimit, RateLimitPresets } from '@healthai/services'
import { getCurrentUser } from '@/lib/auth'
import { z } from 'zod'

export const dynamic = 'force-dynamic'

type RouteContext = {
    params: Promise<{ id: string }>
}

// GET /api/agents/[id] - Get single agent
async function getAgentHandler(
    request: NextRequest,
    context: RouteContext
) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await context.params

        const agent = await AgentService.getAgentById(user.tenantId, id)

        return NextResponse.json({ agent })
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Failed to fetch agent'
        return NextResponse.json(
            { error: errorMessage },
            { status: 500 }
        )
    }
}

// PATCH /api/agents/[id] - Update agent
async function updateAgentHandler(
    request: NextRequest,
    context: RouteContext
) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await context.params
        const body = await request.json()

        // Validation schema (all fields optional for PATCH)
        const schema = z.object({
            name: z.string().min(1).optional(),
            slug: z.string().regex(/^[a-z0-9-]+$/).optional(),
            description: z.string().optional(),
            agentType: z.enum(['master', 'specialized', 'outbound']).optional(),
            channels: z.array(z.string()).optional(),
            systemPrompt: z.string().min(10).optional(),
            voiceConfig: z.record(z.any()).nullable().optional(),
            chatConfig: z.record(z.any()).nullable().optional(),
            whatsappConfig: z.record(z.any()).nullable().optional(),
            emailConfig: z.record(z.any()).nullable().optional(),
            llmConfig: z.object({
                provider: z.enum(['openai', 'anthropic']),
                integrationId: z.string(),
                model: z.string(),
                temperature: z.number().optional(),
                maxTokens: z.number().optional()
            }).nullable().optional(),
            allowedTools: z.array(z.string()).optional(),
            isRouter: z.boolean().optional(),
            routingRules: z.record(z.any()).nullable().optional(),
            maxTurns: z.number().optional(),
            fallbackMessage: z.string().optional(),
            isOutbound: z.boolean().optional(),
            isActive: z.boolean().optional(),
            priority: z.number().optional()
        })

        const data = schema.parse(body)

        // Update agent
        const agent = await AgentService.updateAgent(user.tenantId, id, data)

        return NextResponse.json({ agent })
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: 'Validation error', details: error.errors },
                { status: 400 }
            )
        }

        const errorMessage = error instanceof Error ? error.message : 'Failed to update agent'
        return NextResponse.json(
            { error: errorMessage },
            { status: 500 }
        )
    }
}

// DELETE /api/agents/[id] - Delete agent (soft delete)
async function deleteAgentHandler(
    request: NextRequest,
    context: RouteContext
) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await context.params

        await AgentService.deleteAgent(user.tenantId, id)

        return NextResponse.json({ success: true })
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Failed to delete agent'
        return NextResponse.json(
            { error: errorMessage },
            { status: 500 }
        )
    }
}

export const GET = withRateLimit(getAgentHandler, RateLimitPresets.general)
export const PATCH = withRateLimit(updateAgentHandler, RateLimitPresets.general)
export const DELETE = withRateLimit(deleteAgentHandler, RateLimitPresets.general)
