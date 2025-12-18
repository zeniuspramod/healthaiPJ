
import { NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

export async function POST(request: Request) {
    try {
        const tenantId = 'cmj0y7rov0000he1q96mvj3r2'

        console.log(`Checking TenantConfig for ${tenantId}...`)

        const tenant = await prisma.tenant.findUnique({
            where: { id: tenantId }
        })

        if (!tenant) {
            return NextResponse.json({ error: 'Tenant not found' }, { status: 404 })
        }

        const config = await prisma.tenantConfig.findUnique({
            where: { tenantId: tenantId }
        })

        if (config) {
            return NextResponse.json({ message: 'TenantConfig already exists', config })
        }

        console.log('TenantConfig MISSING. Creating it now...')

        // Construct connection string logic (simplified from TenantService)
        // Fallback to current DB for now if isolated credentials aren't known here
        let connectionString = tenant.dedicatedDatabaseUrl || process.env.DATABASE_URL

        if (!connectionString) {
            return NextResponse.json({ error: 'No connection string available' }, { status: 500 })
        }

        const newConfig = await prisma.tenantConfig.create({
            data: {
                tenantId: tenant.id,
                tenantName: tenant.name,
                deploymentModel: tenant.deploymentModel,
                databaseConnectionString: connectionString,
                superAdminApiUrl: process.env.SUPER_ADMIN_API_BASE_URL || 'http://localhost:3000/api',
                superAdminApiKey: process.env.SUPER_ADMIN_API_KEY || 'development-super-admin-key',
            }
        })

        return NextResponse.json({ message: 'TenantConfig created successfully', config: newConfig })

    } catch (error: any) {
        console.error('Fix Tenant Error:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
    }
}
