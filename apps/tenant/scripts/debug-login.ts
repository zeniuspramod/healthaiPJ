
import { ManagementClient } from '@healthai/database'
import dotenv from 'dotenv'
import path from 'path'

// Load environment from apps/tenant/.env
dotenv.config({ path: path.resolve(process.cwd(), 'apps/tenant/.env') })

// From previous step finding
const TENANT_ID = 'cmk6tvpcd0000k4ertdctyw07'

async function main() {
    console.log('--- DEBUG LOGIN SCRIPT ---')
    console.log('Tenant:', TENANT_ID)

    // 1. Check Management DB (License Check)
    console.log('Checking Management DB License access...')
    const url = process.env.MANAGEMENT_DATABASE_URL || process.env.DATABASE_URL
    console.log('Management DB URL:', url)

    const managementDb = new ManagementClient({
        datasources: {
            db: { url }
        }
    })

    try {
        const activeLicenses = await managementDb.subscriptionLicense.findMany({
            where: {
                subscription: {
                    tenantId: TENANT_ID,
                    status: 'active',
                },
                isActive: true,
            },
            include: { licenseType: true }
        })
        console.log(`Licenses found: ${activeLicenses.length}`)
    } catch (e) {
        console.error('FAILED to query Management DB:', e)
    } finally {
        await managementDb.$disconnect()
    }
}

main()
