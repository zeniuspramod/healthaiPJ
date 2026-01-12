/**
 * Test Auth Gateway Integration
 * Creates a real session and tests the callback flow
 */

const { PrismaClient } = require('@prisma/client')
const crypto = require('crypto')
const fetch = require('node-fetch')

// Use management database
const managementDb = new PrismaClient({
    datasources: {
        db: {
            url: process.env.MANAGEMENT_DATABASE_URL || 'postgresql://postgres:password@localhost:5432/healthai_management'
        }
    }
})

async function testAuthGatewayIntegration() {
    console.log('=== Testing Auth Gateway Integration ===\n')

    try {
        // 1. Check if user exists in auth_identities
        const email = 'pramod.joshi@zeniusit.com'
        console.log(`1. Checking AuthIdentity for: ${email}`)
        
        const identity = await managementDb.authIdentity.findUnique({
            where: { email }
        })

        if (!identity) {
            console.log('❌ AuthIdentity not found')
            console.log('Creating a test AuthIdentity...')
            
            // Create a test identity
            const testIdentity = await managementDb.authIdentity.create({
                data: {
                    email: email,
                    passwordHash: '$2b$10$test.hash.for.testing', // Dummy hash
                    userId: 'test-user-id',
                    portal: 'tenant',
                    role: 'admin',
                    tenantId: 'test-tenant-id',
                    isActive: true,
                    mfaEnabled: false
                }
            })
            
            console.log('✅ Test AuthIdentity created')
            identity = testIdentity
        }

        console.log('✅ AuthIdentity found:')
        console.log(`   - Portal: ${identity.portal}`)
        console.log(`   - Role: ${identity.role}`)
        console.log(`   - TenantId: ${identity.tenantId}`)
        console.log(`   - IsActive: ${identity.isActive}`)

        // 2. Create a session (simulate Auth Gateway)
        console.log('\n2. Creating session (simulating Auth Gateway)...')
        
        const sessionToken = crypto.randomBytes(32).toString('hex')
        const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours

        const session = await managementDb.crossPortalSession.create({
            data: {
                sessionToken,
                userId: identity.userId,
                email: identity.email,
                role: identity.role,
                tenantId: identity.tenantId,
                tenantType: 'hospital',
                deploymentModel: 'shared',
                databaseUrl: null,
                targetPortal: identity.portal,
                ipAddress: '127.0.0.1',
                userAgent: 'Test Integration',
                expiresAt
            }
        })

        console.log('✅ Session created:')
        console.log(`   - Token: ${session.sessionToken.substring(0, 15)}...`)
        console.log(`   - Target Portal: ${session.targetPortal}`)
        console.log(`   - Expires: ${session.expiresAt}`)

        // 3. Test callback URL
        console.log('\n3. Testing callback URL...')
        const callbackUrl = `http://localhost:3001/api/auth/callback?token=${session.sessionToken}`
        console.log(`   URL: ${callbackUrl}`)

        try {
            const response = await fetch(callbackUrl, {
                method: 'GET',
                redirect: 'manual' // Don't follow redirects
            })

            console.log(`   Response status: ${response.status}`)
            
            if (response.status === 307 || response.status === 302) {
                const location = response.headers.get('location')
                console.log(`   Redirect to: ${location}`)
                
                if (location && location.includes('/dashboard')) {
                    console.log('✅ SUCCESS: Callback redirected to dashboard!')
                } else if (location && location.includes('/login')) {
                    console.log('❌ FAILED: Callback redirected to login (authentication failed)')
                } else {
                    console.log(`❓ UNKNOWN: Unexpected redirect to ${location}`)
                }
            } else {
                const body = await response.text()
                console.log(`   Response body: ${body.substring(0, 200)}...`)
            }

        } catch (fetchError) {
            console.error('❌ Fetch error:', fetchError.message)
        }

        // 4. Clean up test session
        console.log('\n4. Cleaning up test session...')
        await managementDb.crossPortalSession.delete({
            where: { id: session.id }
        })
        console.log('✅ Test session cleaned up')

        console.log('\n=== Integration Test Complete ===')

    } catch (error) {
        console.error('❌ Error:', error)
    } finally {
        await managementDb.$disconnect()
    }
}

testAuthGatewayIntegration()