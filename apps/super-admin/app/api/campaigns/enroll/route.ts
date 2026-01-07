import { NextRequest, NextResponse } from 'next/server'
import { PlatformCampaignService } from '@healthai/services'
import { getCurrentUser } from '@/lib/auth'
import { z } from 'zod'

const enrollSchema = z.object({
    campaignId: z.string().min(1),
    leadId: z.string().min(1)
})

export async function POST(req: NextRequest) {
    try {
        const session = await getCurrentUser()
        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await req.json()

        // Validate input
        const validation = enrollSchema.safeParse(body)
        if (!validation.success) {
            return NextResponse.json({ error: 'Invalid input', details: validation.error }, { status: 400 })
        }

        const enrollment = await PlatformCampaignService.enrollInCampaign(
            body.campaignId,
            body.leadId,
            'lead'
        )

        return NextResponse.json({ enrollment }, { status: 200 })
    } catch (error) {
        console.error('[API] Error enrolling lead in campaign:', error)
        return NextResponse.json(
            { error: 'Failed to enroll lead in campaign' },
            { status: 500 }
        )
    }
}
