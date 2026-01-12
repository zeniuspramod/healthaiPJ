/**
 * Debug Auth Gateway Flow
 * Tests the complete flow from Auth Gateway to Tenant Portal
 */

const { managementDb } = require('@healthai/database')

async function debugAuthGatewayFlow() {
    console.log('=== Auth Gateway Flow Debug ===\n')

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
        console.log(`   - ID: ${identity.id}`)
        console.log(`   - Email: ${identity.email}`)
        console.log(`   - Portal: ${identity.portal}`)
        console.log(`   - Role: ${identity.role}`)
        console.log(`   - TenantId: ${identity.tenantId}`)
        console.log(`   - IsActive: ${identity.isActive}`)

        // 2. Check existing cross-portal sessions
        console.log('\n2. Checking existing CrossPortal sessions:')
        const existingSessions = await managementDb.crossPortalSession.findMany({
            where: { email },
            orderBy: { createdAt: 'desc' }
        })

        console.log(`   Found ${existingSessions.length} sessions:`)
        existingSessions.forEach((session, index) => {
            console.log(`   Session ${index + 1}:`)
            console.log(`     - Token: ${session.sessionToken.substring(0, 10)}...`)
            console.log(`     - Target Portal: ${session.targetPortal}`)
            console.log(`     - Expires: ${session.expiresAt}`)
            console.log(`     - Created: ${session.createdAt}`)
            console.log(`     - Is Expired: ${session.expiresAt < new Date()}`)
        })

        // 3. Test creating a new session (simulate Auth Gateway)
        console.log('\n3. Testing session creation (simulating Auth Gateway):')
        
        const { CrossPortalSessionService } = require('@healthai/services')
        
        const sessionData = {
            userId: identity.userId,
            email: identity.email,
            role: identity.role,
            tenantId: identity.tenantId,
            tenantType: 'hospital', // Default for testing
            deploymentModel: 'shared',
            databaseUrl: null,
            targetPortal: 'tenant',
            ipAddress: '127.0.0.1',
            userAgent: 'Debug Script'
        }

        const newSession = await CrossPortalSessionService.createSession(sessionData)
        console.log('✅ Session created successfully:')
        console.log(`   - Session Token: ${newSession.sessionToken}`)
        console.log(`   - Target Portal: ${newSession.targetPortal}`)
        console.log(`   - Expires At: ${newSession.expiresAt}`)

        // 4. Test session validation
        console.log('\n4. Testing session validation:')
        const validatedSession = await CrossPortalSessionService.validateSession(newSession.sessionToken)
        
        if (validatedSession) {
            console.log('✅ Session validation successful:')
            console.log(`   - User ID: ${validatedSession.userId}`)
            console.log(`   - Email: ${validatedSession.email}`)
            console.log(`   - Target Portal: ${validatedSession.targetPortal}`)
        } else {
            console.log('❌ Session validation failed')
        }

        // 5. Generate callback URL
        console.log('\n5. Generated callback URL for testing:')
        const callbackUrl = `http://localhost:3001/api/auth/callback?token=${newSession.sessionToken}`
        console.log(`   ${callbackUrl}`)

        console.log('\n=== Debug Complete ===')
        console.log('\nNext steps:')
        console.log('1. Start tenant portal: cd healthai-platform/apps/tenant && npm run dev')
        console.log('2. Test callback URL in browser')
        console.log('3. Check if it redirects to dashboard without login')

    } catch (error) {
        console.error('❌ Debug error:', error)
    } finally {
        await managementDb.$disconnect()
    }
}

// Run the debug
debugAuthGatewayFlow()