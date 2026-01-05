
import { NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'

import { QueueService } from '@healthai/services'

export async function GET() {
    try {
        const user = await getCurrentUser()

        if (!user?.tenantId) {
            return NextResponse.json(
                { error: 'Unauthorized', details: 'No tenant ID found' },
                { status: 401 }
            )
        }

        const queue = await QueueService.getActiveQueue(user.tenantId)
        const stats = await QueueService.getQueueStats(user.tenantId)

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
