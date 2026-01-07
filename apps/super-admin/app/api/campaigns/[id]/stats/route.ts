
import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { managementDb } from '@healthai/database'

// Force recompile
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

        // Gather stats
        // Total Enrolled
        const totalEnrolled = await managementDb.platformCampaignEnrollment.count({
            where: { campaignId: id }
        })

        // Active
        const active = await managementDb.platformCampaignEnrollment.count({
            where: { campaignId: id, status: 'active' }
        })

        // Completed
        const completed = await managementDb.platformCampaignEnrollment.count({
            where: { campaignId: id, status: 'completed' }
        })

        // Failed (if we had a failed status, for now just use a placeholder or error check logic)
        // const failed = ...

        return NextResponse.json({
            stats: {
                totalEnrolled,
                active,
                completed
            }
        })
    } catch (error) {
        console.error('[API] Error fetching campaign stats:', error)
        return NextResponse.json(
            { error: 'Failed to fetch campaign stats' },
            { status: 500 }
        )
    }
}
