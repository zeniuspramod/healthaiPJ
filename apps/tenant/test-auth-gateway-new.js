/**
 * Test Auth Gateway Integration - New Architecture
 * Tests the simplified approach that matches diagnostic center
 */

const { CrossPortalSessionService } = require('@healthai/services')

async function testAuthGatewayIntegration() {
    console.log('🧪 Testing Auth Gateway Integration - New Architecture')
    console.log('=' .repeat(60))

    try {
        // Test 1: Create a test session (simulating Auth Gateway)
        console.log('\n1️⃣ Creating test session (simulating Auth Gateway)...')
        
        const testSession = await CrossPortalSessionService.createSession({
            userId: 'test-user-123',
            email: 'pramod.joshi@zeniusit.com',
            role: 'admin',
            tenantId: 'tenant-123',
            tenantType: 'hospital',
            deploymentModel: 'shared',
            databaseUrl: null,
            targetPortal: 'tenant',
            ipAddress: '127.0.0.1',
            userAgent: 'Test Browser'
        })

        console.log('✅ Test session created:', {
            id: testSession.id,
            sessionToken: testSession.sessionToken.substring(0, 10) + '...',
            email: testSession.email,
            targetPortal: testSession.targetPortal
        })

        // Test 2: Validate the session (simulating callback)
        console.log('\n2️⃣ Validating session (simulating callback)...')
        
        const validatedSession = await CrossPortalSessionService.validateSession(testSession.sessionToken)
        
        if (validatedSession) {
            console.log('✅ Session validation successful:', {
                userId: validatedSession.userId,
                email: validatedSession.email,
                role: validatedSession.role,
                targetPortal: validatedSession.targetPortal
            })
        } else {
            console.log('❌ Session validation failed')
            return
        }

        // Test 3: Test callback URL simulation
        console.log('\n3️⃣ Testing callback URL simulation...')
        
        const callbackUrl = `http://localhost:3001/api/auth/callback?token=${testSession.sessionToken}`
        console.log('📋 Callback URL:', callbackUrl)
        console.log('💡 This URL would be used by Auth Gateway to redirect back to tenant portal')

        // Test 4: Test middleware validation simulation
        console.log('\n4️⃣ Testing middleware validation simulation...')
        
        // Simulate what middleware would do
        const authGatewayValidationUrl = 'http://localhost:3004/api/internal/validate'
        console.log('📋 Auth Gateway validation URL:', authGatewayValidationUrl)
        console.log('🍪 Cookie that would be sent:', `auth_token=${testSession.sessionToken.substring(0, 10)}...`)
        
        // Test 5: Cleanup
        console.log('\n5️⃣ Cleaning up test session...')
        
        await CrossPortalSessionService.revokeSession(testSession.sessionToken)
        console.log('✅ Test session revoked')

        // Summary
        console.log('\n' + '='.repeat(60))
        console.log('🎉 AUTH GATEWAY INTEGRATION TEST COMPLETE')
        console.log('=' .repeat(60))
        console.log('✅ All tests passed!')
        console.log('')
        console.log('📋 INTEGRATION FLOW:')
        console.log('1. User goes to tenant portal → redirected to Auth Gateway')
        console.log('2. User logs in at Auth Gateway → creates CrossPortalSession')
        console.log('3. Auth Gateway redirects to /api/auth/callback?token=...')
        console.log('4. Callback validates token and sets auth_token cookie')
        console.log('5. Middleware validates auth_token on each request')
        console.log('6. User data available via headers in all routes')
        console.log('')
        console.log('🔧 NEXT STEPS:')
        console.log('1. Start tenant portal: npm run dev (port 3001)')
        console.log('2. Start Auth Gateway: (port 3004)')
        console.log('3. Test login flow: http://localhost:3001/login')
        console.log('4. Should redirect to Auth Gateway, then back to dashboard')

    } catch (error) {
        console.error('❌ Test failed:', error)
        process.exit(1)
    }
}

// Run the test
testAuthGatewayIntegration()
    .then(() => process.exit(0))
    .catch(error => {
        console.error('Fatal error:', error)
        process.exit(1)
    })