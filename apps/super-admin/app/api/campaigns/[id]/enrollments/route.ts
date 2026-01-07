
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
        const { searchParams } = new URL(req.url)
        const page = parseInt(searchParams.get('page') || '1')
        const pageSize = parseInt(searchParams.get('pageSize') || '20')
        const skip = (page - 1) * pageSize

        const [enrollments, total] = await Promise.all([
            managementDb.platformCampaignEnrollment.findMany({
                where: { campaignId: id },
                orderBy: { createdAt: 'desc' },
                take: pageSize,
                skip,
                include: {
                    // Try to include related entity info if possible or just fetch raw
                }
            }),
            managementDb.platformCampaignEnrollment.count({
                where: { campaignId: id }
            })
        ])

        return NextResponse.json({
            enrollments,
            total,
            page,
            pageSize,
            totalPages: Math.ceil(total / pageSize)
        })
    } catch (error) {
        console.error('[API] Error fetching enrollments:', error)
        return NextResponse.json(
            { error: 'Failed to fetch enrollments' },
            { status: 500 }
        )
    }
}
