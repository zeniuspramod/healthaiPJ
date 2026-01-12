/**
 * Check User Identity in Auth System
 */

import { managementDb } from '@healthai/database'

async function checkUserIdentity() {
    console.log('=== Checking User Identity ===\n')

    try {
        const email = 'pramod.joshi@zeniusit.com'
        
        // Check AuthIdentity
        const identity = await managementDb.authIdentity.findUnique({
            where: { email }
        })

        if (!identity) {
            console.log('❌ AuthIdentity not found')
            return
        }

        console.log('✅ AuthIdentity found:')
        console.log(`   - ID: ${identity.id}`)
        console.log(`   - Email: ${identity.email}`)
        console.log(`   - Portal: ${identity.portal}`)
        console.log(`   - Role: ${identity.role}`)
        console.log(`   - TenantId: ${identity.tenantId}`)
        console.log(`   - UserId: ${identity.userId}`)
        console.log(`   - IsActive: ${identity.isActive}`)
        console.log(`   - MFA Enabled: ${identity.mfaEnabled}`)

        // Check if there are any existing sessions
        console.log('\n=== Checking Existing Sessions ===')
        const sessions = await managementDb.crossPortalSession.findMany({
            where: { email },
            orderBy: { createdAt: 'desc' },
            take: 5
        })

        console.log(`Found ${sessions.length} sessions:`)
        sessions.forEach((session, index) => {
            console.log(`\nSession ${index + 1}:`)
            console.log(`   - Token: ${session.sessionToken.substring(0, 15)}...`)
            console.log(`   - Target Portal: ${session.targetPortal}`)
            console.log(`   - User ID: ${session.userId}`)
            console.log(`   - Tenant ID: ${session.tenantId}`)
            console.log(`   - Expires: ${session.expiresAt}`)
            console.log(`   - Is Expired: ${session.expiresAt < new Date()}`)
            console.log(`   - Created: ${session.createdAt}`)
        })

        // Test what UserResolverService would return
        console.log('\n=== Testing UserResolverService Resolution ===')
        const { UserResolverService } = await import('@healthai/services')
        
        try {
            const resolution = await UserResolverService.resolveUser(email, 'test-password')
            if (resolution) {
                console.log('✅ UserResolverService resolution successful:')
                console.log(`   - Target Portal: ${resolution.targetPortal}`)
                console.log(`   - Redirect URL: ${resolution.redirectUrl}`)
                console.log(`   - User ID: ${resolution.userId}`)
                console.log(`   - Tenant ID: ${resolution.tenantId}`)
                console.log(`   - Role: ${resolution.role}`)
            } else {
                console.log('❌ UserResolverService resolution failed (likely wrong password)')
            }
        } catch (error) {
            console.log('❌ UserResolverService error:', error.message)
        }

    } catch (error) {
        console.error('Error:', error)
    } finally {
        await managementDb.$disconnect()
    }
}

checkUserIdentity()