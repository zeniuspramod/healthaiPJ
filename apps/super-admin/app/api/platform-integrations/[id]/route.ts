import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { PlatformIntegrationService } from '@healthai/services'

/**
 * DELETE /api/platform-integrations/[id]
 * Delete a platform integration
 */
export async function DELETE(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getCurrentUser()
        const params = await context.params

        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        await PlatformIntegrationService.deleteIntegration(params.id)

        return NextResponse.json({ success: true })
    } catch (error: any) {
        console.error('Failed to delete platform integration:', error)
        return NextResponse.json(
            { error: error.message || 'Failed to delete integration' },
            { status: 500 }
        )
    }
}
