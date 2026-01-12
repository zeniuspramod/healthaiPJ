/**
 * Check existing sessions in database
 */

import { managementDb } from '@healthai/database'

async function checkSessions() {
    console.log('=== Checking CrossPortal Sessions ===\n')

    try {
        // Check all sessions
        const sessions = await managementDb.crossPortalSession.findMany({
            orderBy: { createdAt: 'desc' },
            take: 10
        })

        console.log(`Found ${sessions.length} sessions:`)
        sessions.forEach((session, index) => {
            console.log(`\nSession ${index + 1}:`)
            console.log(`  Token: ${session.sessionToken.substring(0, 15)}...`)
            console.log(`  Email: ${session.email}`)
            console.log(`  Target Portal: ${session.targetPortal}`)
            console.log(`  Expires: ${session.expiresAt}`)
            console.log(`  Is Expired: ${session.expiresAt < new Date()}`)
        })

        // Check auth identities
        console.log('\n=== Checking Auth Identities ===\n')
        const identities = await managementDb.authIdentity.findMany({
            where: { portal: 'tenant' },
            take: 5
        })

        console.log(`Found ${identities.length} tenant portal identities:`)
        identities.forEach((identity, index) => {
            console.log(`\nIdentity ${index + 1}:`)
            console.log(`  Email: ${identity.email}`)
            console.log(`  Portal: ${identity.portal}`)
            console.log(`  Role: ${identity.role}`)
            console.log(`  TenantId: ${identity.tenantId}`)
            console.log(`  IsActive: ${identity.isActive}`)
        })

    } catch (error) {
        console.error('Error:', error)
    } finally {
        await managementDb.$disconnect()
    }
}

checkSessions()