
import { NextRequest, NextResponse } from 'next/server'
import { PlatformCampaignService } from '@healthai/services'
import { getCurrentUser } from '@/lib/auth'
import { z } from 'zod'
import { managementDb } from '@healthai/database'

const updateSchema = z.object({
    status: z.enum(['active', 'paused', 'completed', 'stopped'])
})

export async function GET(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getCurrentUser()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await context.params

        const campaign = await managementDb.platformCampaign.findUnique({
            where: { id },
            include: {
                steps: {
                    orderBy: { stepOrder: 'asc' }
                },
                _count: {
                    select: { enrollments: true }
                }
            }
        })

        if (!campaign) {
            return NextResponse.json({ error: 'Campaign not found' }, { status: 404 })
        }

        return NextResponse.json({ campaign })
    } catch (error) {
        console.error('[API] Error fetching campaign:', error)
        return NextResponse.json(
            { error: 'Failed to fetch campaign' },
            { status: 500 }
        )
    }
}

export async function PATCH(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getCurrentUser()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await context.params
        const body = await req.json()

        const validation = updateSchema.safeParse(body)
        if (!validation.success) {
            return NextResponse.json({ error: 'Invalid input', details: validation.error }, { status: 400 })
        }

        const campaign = await managementDb.platformCampaign.update({
            where: { id },
            data: { status: validation.data.status }
        })

        return NextResponse.json({ campaign })
    } catch (error) {
        console.error('[API] Error updating campaign:', error)
        return NextResponse.json(
            { error: 'Failed to update campaign' },
            { status: 500 }
        )
    }
}

export async function DELETE(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getCurrentUser()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await context.params

        // Optionally check if we should block delete if active enrollments
        await managementDb.platformCampaign.delete({
            where: { id }
        })

        return NextResponse.json({ success: true })
    } catch (error) {
        console.error('[API] Error deleting campaign:', error)
        return NextResponse.json(
            { error: 'Failed to delete campaign' },
            { status: 500 }
        )
    }
}
