/**
 * Fix malformed database instance username
 * Remove trailing space from username that's causing invalid connection string errors
 */

import { prisma } from '../packages/database/src/index'

async function fixDatabaseInstance() {
    const tenantId = 'cmjlk8uxq000lzd7p1hznvvai'

    console.log(`Finding database instance for tenant ${tenantId}...`)

    const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        include: { databaseInstance: true }
    })

    if (!tenant) {
        console.error('Tenant not found')
        process.exit(1)
    }

    if (!tenant.databaseInstance) {
        console.error('Database instance not found')
        process.exit(1)
    }

    const instance = tenant.databaseInstance
    console.log(`Current username: "${instance.username}"`)
    console.log(`Username length: ${instance.username.length}`)

    // Check if username has trailing space
    const trimmedUsername = instance.username.trim()

    if (instance.username !== trimmedUsername) {
        console.log(`Fixing username: "${instance.username}" -> "${trimmedUsername}"`)

        await prisma.databaseInstance.update({
            where: { id: instance.id },
            data: {
                username: trimmedUsername
            }
        })

        console.log('✅ Username fixed successfully!')
    } else {
        console.log('Username is already correct (no trailing space)')
    }

    await prisma.$disconnect()
}

fixDatabaseInstance().catch(console.error)
