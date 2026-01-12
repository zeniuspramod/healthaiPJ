/**
 * Test Manual Session Creation
 * Simulates what Auth Gateway does
 */

const { PrismaClient } = require('@prisma/client')
const crypto = require('crypto')

// Use management database
const managementDb = new PrismaClient({
    datasources: {
        db: {
            url: process.env.MANAGEMENT_DATABASE_URL || 'postgresql://postgres:password@localhost:5432/healthai_management'
        }
    }
})

async function testManualSession() {
    console.log('=== Testing Manual Session Creation ===\n')

    try {
        // 1. Check if user exists in auth_identities
        const email = 'pramod.joshi@zeniusit.com'
        console.log(`1. Checking AuthIdentity for: ${email}`)
        
        const identity = await managementDb.authIdentity.findUnique({
            where: { email }
        })

        if (!identity) {
            console.log('❌ AuthIdentity not found')
            return
        }

        console.log('✅ AuthIdentity found:')
        console.log(`   - Portal: ${identity.portal}`)
        console.log(`   - Role: ${identity.role}`)
        console.log(`   - TenantId: ${identity.tenantId}`)
        console.log(`   - IsActive: ${identity.isActive}`)

        // 2. Create a manual session (simulate Auth Gateway)
        console.log('\n2. Creating manual session...')
        
        const sessionToken = crypto.randomBytes(32).toString('hex')
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours

        const session = await managementDb.crossPortalSession.create({
            data: {
                sessionToken,
                userId: identity.userId,
                email: identity.email,
                role: identity.role,
                tenantId: identity.tenantId,
                tenantType: 'hospital', // Default for testing
                deploymentModel: 'shared',
                databaseUrl: null,
                targetPortal: identity.portal,
                ipAddress: '127.0.0.1',
                userAgent: 'Manual Test',
                expiresAt
            }
        })

        console.log('✅ Session created:')
        console.log(`   - Token: ${session.sessionToken}`)
        console.log(`   - Target Portal: ${session.targetPortal}`)
        console.log(`   - Expires: ${session.expiresAt}`)

        // 3. Test callback URL
        console.log('\n3. Test callback URL:')
        const callbackUrl = `http://localhost:3001/api/auth/callback?token=${session.sessionToken}`
        console.log(`   ${callbackUrl}`)

        console.log('\n4. You can now test this URL in your browser!')
        console.log('   Expected: Should redirect to /dashboard without login')

    } catch (error) {
        console.error('❌ Error:', error)
    } finally {
        await managementDb.$disconnect()
    }
}

testManualSession()