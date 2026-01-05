
const { PrismaClient } = require('@prisma/client')
// We need to point to the correct generated client location if it's custom
// Based on previous logs: src/generated/management-client
const { getManagementClient } = require('./packages/database/src/client-factory')

async function checkData() {
    try {
        const db = new PrismaClient({
            datasources: {
                db: {
                    url: process.env.DATABASE_URL
                }
            }
        })

        // Count tenants
        const count = await db.tenant.count()
        console.log(`Tenant Count: ${count}`)

        // List first 5
        const tenants = await db.tenant.findMany({ take: 5, select: { name: true } })
        console.log('Tenants:', tenants)

    } catch (e) {
        console.error(e)
    } finally {
        process.exit()
    }
}

checkData()
