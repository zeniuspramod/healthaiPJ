import { auth } from '@/auth'
import { NextResponse } from 'next/server'
import { TenantConfigurationService } from "@/lib/services/tenant-configuration-service"

export async function GET(req: Request) {
    try {
        const session = await auth()
        console.log('[API Config] Session Check:', {
            hasSession: !!session,
            user: session?.user,
            tenantId: session?.user?.tenantId
        })

        if (!session || !session.user || !session.user.tenantId) {
            console.log('[API Config] Unauthorized: Missing session or tenantId')
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const tenantId = session.user.tenantId

        try {
            // Use platform's tenant configuration service
            const config = await TenantConfigurationService.getHydratedConfig(tenantId)
            console.log('[API Config] Successfully fetched config with', config.modules?.length || 0, 'modules')

            return NextResponse.json(config)
        } catch (error) {
            console.error('[API Config] Error fetching tenant config:', error)
            return NextResponse.json(
                { error: 'Failed to fetch tenant configuration' },
                { status: 500 }
            )
        }
    } catch (error) {
        console.error('[API Config] Error fetching tenant config:', error)
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 }
        )
    }
}
