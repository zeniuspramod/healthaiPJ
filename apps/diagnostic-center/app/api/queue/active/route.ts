
import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { QueueService } from '@healthai/services'

export async function GET() {
    try {
        const session = await getServerSession(authOptions)

        if (!session?.user?.tenantId) {
            return NextResponse.json(
                { error: 'Unauthorized', details: 'No tenant ID found' },
                { status: 401 }
            )
        }

        const queue = await QueueService.getActiveQueue(session.user.tenantId)
        const stats = await QueueService.getQueueStats(session.user.tenantId)

        return NextResponse.json({
            queue: queue || [],
            stats: stats || {}
        })
    } catch (error: any) {
        console.error('Error fetching queue:', error)
        return NextResponse.json(
            { error: 'Internal Server Error', details: error.message },
            { status: 500 }
        )
    }
}
