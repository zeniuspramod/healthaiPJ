import { NextRequest, NextResponse } from 'next/server'
import { PlatformLeadService } from '@healthai/services'
import { getCurrentUser } from '@/lib/auth'

export async function POST(req: NextRequest) {
    try {
        const session = await getCurrentUser()
        if (!session || !session.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await req.json()
        const { leadId, type, notes, outcome } = body

        if (!leadId || !type) {
            return NextResponse.json(
                { error: 'Missing required fields: leadId and type' },
                { status: 400 }
            )
        }

        const activity = await PlatformLeadService.addActivity(leadId, {
            type,
            notes,
            outcome,
            performedBy: session.user.id
        })

        return NextResponse.json({ activity }, { status: 201 })
    } catch (error) {
        console.error('[API] Error adding lead activity:', error)
        return NextResponse.json(
            { error: 'Failed to add activity' },
            { status: 500 }
        )
    }
}
