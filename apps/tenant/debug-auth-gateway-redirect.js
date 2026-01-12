#!/usr/bin/env node

/**
 * Debug Auth Gateway Redirect Issue
 * Diagnoses why tenant portal users get server errors when logging in via port 3004
 */

const { managementDb } = require('@healthai/database')

async function debugAuthGatewayRedirect() {
    console.log('🔍 Debugging Auth Gateway Redirect Issue...\n')

    try {
        const email = 'pramod.joshi@zeniusit.com'
        
        console.log(`📧 Checking user: ${email}`)
        
        // 1. Check auth_identities table
        console.log('\n1️⃣ Checking auth_identities...')
        const identity = await managementDb.authIdentity.findUnique({
            where: { email },
            include: {
                tenant: {
                    select: {
                        id: true,
                        name: true,
                        type: true,
                        deploymentModel: true
                    }
                }
            }
        })

        if (!identity) {
            console.log('❌ No identity found in auth_identities table')
            console.log('💡 User needs to be migrated to the new authentication architecture')
            return
        }

        console.log('✅ Identity found:')
        console.log(`   - ID: ${identity.id}`)
        console.log(`   - Email: ${identity.email}`)
        console.log(`   - Portal: ${identity.portal}`)
        console.log(`   - Role: ${identity.role}`)
        console.log(`   - Tenant ID: ${identity.tenantId}`)
        console.log(`   - Active: ${identity.isActive}`)
        console.log(`   - MFA Enabled: ${identity.mfaEnabled}`)

        if (identity.tenant) {
            console.log(`   - Tenant Name: ${identity.tenant.name}`)
            console.log(`   - Tenant Type: ${identity.tenant.type}`)
        }

        // 2. Check portal assignment
        console.log('\n2️⃣ Checking portal assignment...')
        if (identity.portal !== 'tenant') {
            console.log(`❌ Portal is set to '${identity.portal}' instead of 'tenant'`)
            console.log('💡 This user should have portal = "tenant" for tenant portal access')
        } else {
            console.log('✅ Portal correctly set to "tenant"')
        }

        // 3. Check tenant assignment
        console.log('\n3️⃣ Checking tenant assignment...')
        if (!identity.tenantId) {
            console.log('❌ No tenant ID assigned')
            console.log('💡 Tenant portal users must have a tenantId')
        } else {
            console.log(`✅ Tenant ID assigned: ${identity.tenantId}`)
        }

        // 4. Check redirect URL logic
        console.log('\n4️⃣ Checking redirect URL logic...')
        const expectedRedirectUrl = 'http://localhost:3001/api/auth/callback'
        console.log(`Expected redirect URL: ${expectedRedirectUrl}`)

        // 5. Check if tenant portal callback exists
        console.log('\n5️⃣ Checking tenant portal callback endpoint...')
        console.log('The tenant portal should have: /api/auth/callback/route.ts')
        
        // 6. Environment check
        console.log('\n6️⃣ Environment configuration check...')
        console.log('Auth Gateway .env should have:')
        console.log('- TENANT_PORTAL_URL=http://localhost:3001')
        console.log('- NEXTAUTH_URL=http://localhost:3004')
        
        console.log('\nTenant Portal .env should have:')
        console.log('- NEXT_PUBLIC_AUTH_GATEWAY_URL=http://localhost:3004')
        console.log('- PORT=3001')

        // 7. Recommendations
        console.log('\n🔧 RECOMMENDATIONS:')
        
        if (identity.portal !== 'tenant') {
            console.log('1. Fix portal assignment:')
            console.log(`   UPDATE auth_identities SET portal = 'tenant' WHERE email = '${email}';`)
        }
        
        if (!identity.tenantId) {
            console.log('2. Assign tenant ID (replace TENANT_ID with actual tenant ID):')
            console.log(`   UPDATE auth_identities SET tenant_id = 'TENANT_ID' WHERE email = '${email}';`)
        }
        
        if (!identity.isActive) {
            console.log('3. Activate account:')
            console.log(`   UPDATE auth_identities SET is_active = true WHERE email = '${email}';`)
        }

        console.log('\n4. Ensure tenant portal is running on port 3001:')
        console.log('   cd healthai-platform/apps/tenant && npm run dev')
        
        console.log('\n5. Test the flow:')
        console.log('   - Access: http://localhost:3004')
        console.log(`   - Login with: ${email}`)
        console.log('   - Should redirect to: http://localhost:3001/api/auth/callback?token=...')

    } catch (error) {
        console.error('❌ Error:', error.message)
        console.error('Stack:', error.stack)
    }
}

debugAuthGatewayRedirect().catch(console.error)