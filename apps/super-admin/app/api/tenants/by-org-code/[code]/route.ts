import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { DatabaseEncryptionService } from '@healthai/services'

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ code: string }> }
) {
    try {
        // Verify API key - reuse logic from subdomain route
        const authHeader = request.headers.get('authorization')
        if (!authHeader?.startsWith('Bearer ')) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
        }

        const apiKey = authHeader.substring(7)
        if (apiKey !== process.env.SUPER_ADMIN_API_KEY) {
            return NextResponse.json({ error: 'Invalid API key' }, { status: 401 })
        }

        const { code } = await params
        const codeUpper = code.toUpperCase()

        // Get tenant by orgCode
        console.log(`[SuperAdmin API] Searching for tenant with orgCode: ${codeUpper}`)
        const tenant = await prisma.tenant.findUnique({
            where: { orgCode: codeUpper },
            select: {
                id: true,
                name: true,
                deploymentModel: true,
                subdomain: true,
                dedicatedDatabaseUrl: true,
                orgCode: true
            }
        })

        if (!tenant) {
            console.log(`[SuperAdmin API] Tenant not found for orgCode: ${codeUpper}`)
            return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })
        }
        console.log(`[SuperAdmin API] Found tenant: ${tenant.id}`)

        let databaseUrl: string | undefined

        if (tenant.deploymentModel === 'isolated' && tenant.dedicatedDatabaseUrl) {
            console.log(`[SuperAdmin API] Decrypting database Config for tenant ${tenant.id}`)
            try {
                const encryptedData = DatabaseEncryptionService.deserialize(tenant.dedicatedDatabaseUrl)
                const config = DatabaseEncryptionService.decryptConfig(encryptedData)
                databaseUrl = DatabaseEncryptionService.buildConnectionString(config)
            } catch (decryptError) {
                console.error(`[SuperAdmin API] Decryption failed:`, decryptError)
                throw decryptError;
            }
        }

        // Return the resolved tenant info needed by the Patient App
        const response = {
            tenantId: tenant.id,
            tenantName: tenant.name,
            // Patient app might want to redirect to subdomain if found
            subdomain: tenant.subdomain,
            deploymentModel: tenant.deploymentModel,
            databaseUrl
        }

        return NextResponse.json(response)
    } catch (error) {
        console.error('[SuperAdmin API] Error fetching tenant by orgCode:', error)
        return NextResponse.json(
            { error: 'Internal server error', details: (error as Error).message },
            { status: 500 }
        )
    }
}
