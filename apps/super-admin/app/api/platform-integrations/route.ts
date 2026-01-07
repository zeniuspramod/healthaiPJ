import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { PlatformIntegrationService } from '@healthai/services'

/**
 * GET /api/platform-integrations
 * List all platform integrations
 */
export async function GET(request: NextRequest) {
    try {
        const session = await getCurrentUser()

        if (!session?.user) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const category = searchParams.get('category')

        let integrations
        if (category) {
            integrations = await PlatformIntegrationService.getIntegrationsByCategory(category)
        } else {
            // Get all integrations grouped by category
            const categories = ['email', 'sms', 'payment', 'analytics', 'storage', 'video', 'llm', 'insurance', 'messaging']
            const allIntegrations = await Promise.all(
                categories.map(cat => PlatformIntegrationService.getIntegrationsByCategory(cat))
            )
            integrations = allIntegrations.flat()
        }

        return NextResponse.json({ integrations })
    } catch (error) {
        console.error('Failed to fetch platform integrations:', error)
        return NextResponse.json(
            { error: 'Failed to fetch integrations' },
            { status: 500 }
        )
    }
}

/**
 * POST /api/platform-integrations
 * Create a new platform integration
 */
export async function POST(request: NextRequest) {
    try {
        const session = await getCurrentUser()

        if (!session?.user?.id) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const body = await request.json()
        const { provider, category, config, name } = body

        if (!provider || !category || !config) {
            return NextResponse.json(
                { error: 'Missing required fields' },
                { status: 400 }
            )
        }

        const integration = await PlatformIntegrationService.configureIntegration(
            provider,
            category,
            config,
            session.user.id,
            { name }
        )

        return NextResponse.json({ integration }, { status: 201 })
    } catch (error: any) {
        console.error('Failed to create platform integration:', error)
        return NextResponse.json(
            { error: error.message || 'Failed to create integration' },
            { status: 500 }
        )
    }
}
