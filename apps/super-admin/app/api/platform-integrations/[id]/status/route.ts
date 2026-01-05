import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { PlatformIntegrationService } from '@healthai/services'

/**
 * PATCH /api/platform-integrations/[id]/status
 * Update platform integration status
 */
export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getCurrentUser()

        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params
        const body = await request.json()
        const { status } = body

        if (!status || !['active', 'inactive'].includes(status)) {
            return NextResponse.json(
                { error: 'Invalid status. Must be "active" or "inactive"' },
                { status: 400 }
            )
        }

        const integration = await PlatformIntegrationService.updateStatus(id, status)

        return NextResponse.json({ integration })
    } catch (error: any) {
        console.error('Failed to update platform integration status:', error)
        return NextResponse.json(
            { error: error.message || 'Failed to update status' },
            { status: 500 }
        )
    }
}
