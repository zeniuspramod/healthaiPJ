
import { ManagementClient } from '@healthai/database'
import dotenv from 'dotenv'
import path from 'path'

dotenv.config({ path: path.resolve(process.cwd(), 'apps/tenant/.env') })

// Fallback
if (!process.env.MANAGEMENT_DATABASE_URL) {
    process.env.MANAGEMENT_DATABASE_URL = process.env.DATABASE_URL
}

async function main() {
    console.log('--- DEBUG TENANT LOOKUP ---')
    console.log('Management DB URL:', process.env.MANAGEMENT_DATABASE_URL)

    const managementDb = new ManagementClient({
        datasources: { db: { url: process.env.MANAGEMENT_DATABASE_URL } }
    })

    const tenantId = 'cmk6tvpcd0000k4ertdctyw07' // From logs

    try {
        console.log(`Looking up tenant: ${tenantId}`)
        const tenant = await managementDb.tenant.findUnique({
            where: { id: tenantId }
        })

        if (tenant) {
            console.log('✅ Tenant Found!')
            console.log('Type:', tenant.type)
            console.log('Deployment:', tenant.deploymentModel)

            if (tenant.type !== 'diagnostic_center') {
                console.log('Tenant is HOSPITAL/CLINIC. Should use Application DB.')
            } else {
                console.log('Tenant is DIAGNOSTIC. Should use Diagnostic DB.')
            }
        } else {
            console.error('❌ Tenant NOT FOUND in Management DB.')
            console.error('This explains why validateSession fails (getDb cannot find type).')
        }

    } catch (e) {
        console.error('❌ Error querying Management DB:', e)
    } finally {
        await managementDb.$disconnect()
    }
}

main()
