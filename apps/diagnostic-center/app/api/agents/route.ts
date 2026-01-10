import { NextRequest, NextResponse } from 'next/server'
import { AgentService } from '@healthai/services'
import { getCurrentUser } from '@/lib/auth'
import { z } from 'zod'

// GET /api/agents - List all agents
export async function GET(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const channel = searchParams.get('channel') || undefined
        const type = searchParams.get('type') || undefined
        const status = searchParams.get('status')

        // Get agents
        let agents = await AgentService.getAgents(user.tenantId, channel)

        // Apply additional filters
        if (type && type !== 'all') {
            agents = agents.filter(a => a.agentType === type)
        }

        if (status === 'active') {
            agents = agents.filter(a => a.isActive)
        } else if (status === 'inactive') {
            agents = agents.filter(a => !a.isActive)
        }

        return NextResponse.json({ agents })
    } catch (error: any) {
        console.error('[API] Error fetching agents:', error)
        return NextResponse.json(
            { error: error.message || 'Failed to fetch agents' },
            { status: 500 }
        )
    }
}

// POST /api/agents - Create new agent
export async function POST(request: NextRequest) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await request.json()

        // Validation schema
        const schema = z.object({
            name: z.string().min(1, 'Name is required'),
            slug: z.string()
                .regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
            description: z.string().optional(),
            agentType: z.enum(['master', 'specialized', 'outbound']),
            channels: z.array(z.string()).min(1, 'At least one channel is required'),
            systemPrompt: z.string().min(10, 'System prompt must be at least 10 characters'),
            voiceConfig: z.record(z.any()).optional(),
            chatConfig: z.record(z.any()).optional(),
            whatsappConfig: z.record(z.any()).optional(),
            emailConfig: z.record(z.any()).optional(),
            llmConfig: z.object({
                provider: z.enum(['openai', 'anthropic']),
                integrationId: z.string(),
                model: z.string(),
                temperature: z.number().optional(),
                maxTokens: z.number().optional()
            }).nullable().optional(),
            allowedTools: z.array(z.string()).optional(),
            isRouter: z.boolean().optional(),
            routingRules: z.record(z.any()).optional(),
            maxTurns: z.number().optional(),
            fallbackMessage: z.string().optional(),
            isOutbound: z.boolean().optional(),
            priority: z.number().optional()
        })

        const data = schema.parse(body)

        // Create agent
        const agent = await AgentService.createAgent(user.tenantId, data)

        return NextResponse.json({ agent }, { status: 201 })
    } catch (error: any) {
        console.error('[API] Error creating agent:', error)

        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: 'Validation error', details: error.errors },
                { status: 400 }
            )
        }

        return NextResponse.json(
            { error: error.message || 'Failed to create agent' },
            { status: 500 }
        )
    }
}
