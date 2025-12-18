
import { TenantService } from '../lib/services/tenant-service'
import { prisma } from '../lib/db'
import { Prisma } from '@healthai/database'
import crypto from 'crypto'

async function main() {
    console.log('🚀 Starting Provisioning Verification...')

    const testId = crypto.randomUUID().substring(0, 8)
    const email = `test-tenant-${testId}@example.com`
    const subdomain = `test-${testId}`

    console.log(`📋 Creating test tenant: ${email} (isolated)`)

    const request = {
        name: `Test Tenant ${testId}`,
        email,
        subdomain,
        deploymentModel: 'isolated',
        adminName: 'Test Admin',
        adminEmail: email,
        phone: '555-0123',
        adminPassword: 'Password123!',
        organizationType: 'clinic',
        type: 'clinic', // Add required type
        timezone: 'UTC', // Add required timezone
        tier: 'professional'
    }

    try {
        const superAdmin = await prisma.superAdmin.findFirst();
        const adminId = superAdmin?.id || 'system-test-user'

        console.log(`👤 Using Admin ID: ${adminId}`)

        // TenantService.createTenant returns the tenant directly or throws
        const tenant = await TenantService.createTenant(request as any, adminId)

        if (tenant) {
            console.log('✅ Tenant created successfully:', tenant.id)

            // 2. Verify Database Isolation
            const createdTenant = await prisma.tenant.findUnique({
                where: { id: tenant.id },
                include: { databaseInstance: true }
            })

            if (createdTenant?.deploymentModel === 'isolated') {
                console.log('✅ Deployment model is ISOLATED')
                if (createdTenant.databaseName) {
                    console.log(`✅ Database assigned: ${createdTenant.databaseName}`)
                } else {
                    console.error('❌ Database Name is MISSING for isolated tenant')
                }
            } else {
                console.error('❌ Tenant created but NOT isolated (Expected isolated)')
            }

        }
    } catch (error) {
        console.error('❌ Tenant creation failed:', error)
    } finally {
        process.exit(0)
    }
}

main()
