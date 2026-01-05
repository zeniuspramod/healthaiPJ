import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { PlatformIntegrationService } from '@healthai/services'

/**
 * POST /api/platform-integrations/[id]/test
 * Test platform integration connection
 */
export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const session = await getCurrentUser()

        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { id } = await params

        const result = await PlatformIntegrationService.testConnection(id)

        return NextResponse.json(result)
    } catch (error: any) {
        console.error('Failed to test platform integration:', error)
        return NextResponse.json(
            {
                success: false,
                error: error.message || 'Failed to test connection'
            },
            { status: 500 }
        )
    }
}
