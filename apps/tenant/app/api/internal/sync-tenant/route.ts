import { NextResponse } from 'next/server'
import { TenantConfigService } from '@/lib/services/tenant-config-service'

export async function POST(request: Request) {
    try {
        // 1. Verify Super Admin Key
        const superAdminKey = request.headers.get('x-super-admin-key')
        const validKey = process.env.SUPER_ADMIN_API_KEY || 'development-super-admin-key' // Sync with Super Admin's key

        if (superAdminKey !== validKey) {
            console.warn('Unauthorized attempt to access sync-tenant API')
            return NextResponse.json(
                { error: 'Unauthorized' },
                { status: 401 }
            )
        }

        // 2. Parse Body
        const body = await request.json()
        const {
            tenantId,
            tenantName,
            deploymentModel,
            superAdminApiUrl, // Optional in payload, fallback to env?
            superAdminApiKey, // We need this to store it for the tenant to call back
            // Other fields...
            databaseConnectionString
        } = body

        if (!tenantId || !tenantName) {
            return NextResponse.json(
                { error: 'Missing required fields: tenantId, tenantName' },
                { status: 400 }
            )
        }

        // 3. Check if exists
        const exists = await TenantConfigService.configExists(tenantId)
        if (exists) {
            return NextResponse.json({ message: 'Tenant config already exists', tenantId })
        }

        // 4. Create Config
        const config = await TenantConfigService.createConfig({
            tenantId,
            tenantName,
            deploymentModel: deploymentModel || 'shared',
            databaseConnectionString,
            // The Tenant needs these to talk BACK to Super Admin
            superAdminApiUrl: superAdminApiUrl || 'http://localhost:3000/api',
            superAdminApiKey: superAdminApiKey || validKey,
        })

        console.log(`[Sync] TenantConfig created for ${tenantName} (${tenantId})`)

        return NextResponse.json({
            success: true,
            message: 'Tenant configuration synced successfully',
            data: {
                tenantId: config.tenantId
            }
        })

    } catch (error: any) {
        console.error('[Sync] Failed to sync tenant config:', error)
        return NextResponse.json(
            { error: `Internal server error: ${error.message}` },
            { status: 500 }
        )
    }
}
