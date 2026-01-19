import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { z } from 'zod'
import { getDiagnosticTenantContext } from '@healthai/database'
import { withRateLimit, RateLimitPresets } from '@healthai/services'

export const dynamic = 'force-dynamic'

type RouteContext = {
    params: Promise<{ id: string; handoffId: string }>
}

// PATCH /api/agents/[id]/handoffs/[handoffId] - Update handoff rule
async function updateHandoffHandler(
    request: NextRequest,
    context: RouteContext
) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id: agentId, handoffId } = await context.params
        const body = await request.json()

        // Validation schema
        const schema = z.object({
            toAgentId: z.string().optional(),
            intent: z.string().optional(),
            keywords: z.array(z.string()).optional(),
            confidence: z.number().min(0).max(1).optional(),
            handoffMessage: z.string().optional(),
            returnToMaster: z.boolean().optional(),
            priority: z.number().optional()
        })

        const data = schema.parse(body)

        // Get database context
        const { db } = await getDiagnosticTenantContext(user.tenantId)

        // Verify handoff exists and belongs to this agent
        const existing = await db.agentHandoff.findUnique({
            where: { id: handoffId }
        })

        if (!existing || existing.fromAgentId !== agentId || existing.tenantId !== user.tenantId) {
            return NextResponse.json(
                { error: 'Handoff not found' },
                { status: 404 }
            )
        }

        // Update handoff
        const handoff = await db.agentHandoff.update({
            where: { id: handoffId },
            data: {
                ...data,
                updatedAt: new Date()
            },
            include: {
                toAgent: {
                    select: {
                        id: true,
                        name: true,
                        agentType: true
                    }
                }
            }
        })

        return NextResponse.json({ handoff })
    } catch (error) {
        if (error instanceof z.ZodError) {
            return NextResponse.json(
                { error: 'Validation error', details: error.errors },
                { status: 400 }
            )
        }

        const errorMessage = error instanceof Error ? error.message : 'Failed to update handoff'
        return NextResponse.json(
            { error: errorMessage },
            { status: 500 }
        )
    }
}

// DELETE /api/agents/[id]/handoffs/[handoffId] - Delete handoff rule
async function deleteHandoffHandler(
    request: NextRequest,
    context: RouteContext
) {
    try {
        const user = await getCurrentUser()
        if (!user?.tenantId) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id: agentId, handoffId } = await context.params

        // Get database context
        const { db } = await getDiagnosticTenantContext(user.tenantId)

        // Verify handoff exists and belongs to this agent
        const existing = await db.agentHandoff.findUnique({
            where: { id: handoffId }
        })

        if (!existing || existing.fromAgentId !== agentId || existing.tenantId !== user.tenantId) {
            return NextResponse.json(
                { error: 'Handoff not found' },
                { status: 404 }
            )
        }

        // Delete handoff
        await db.agentHandoff.delete({
            where: { id: handoffId }
        })

        return NextResponse.json({ success: true })
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Failed to delete handoff'
        return NextResponse.json(
            { error: errorMessage },
            { status: 500 }
        )
    }
}

export const PATCH = withRateLimit(updateHandoffHandler, RateLimitPresets.general)
export const DELETE = withRateLimit(deleteHandoffHandler, RateLimitPresets.general)
