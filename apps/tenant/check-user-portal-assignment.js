#!/usr/bin/env node

/**
 * Check User Portal Assignment
 * Simple script to check if pramod.joshi@zeniusit.com is properly configured for tenant portal
 */

const { execSync } = require('child_process')

async function checkUserPortalAssignment() {
    console.log('🔍 Checking User Portal Assignment...\n')

    try {
        const email = 'pramod.joshi@zeniusit.com'
        
        console.log(`📧 Checking user: ${email}`)
        
        // Use psql to check the user directly
        const query = `
            SELECT 
                id,
                email,
                portal,
                role,
                tenant_id,
                is_active,
                mfa_enabled,
                created_at
            FROM auth_identities 
            WHERE email = '${email}';
        `
        
        console.log('\n🔍 Querying auth_identities table...')
        
        const result = execSync(`psql "postgresql://postgres:zenius@123@localhost:5432/healthai_super_admin" -c "${query}"`, {
            encoding: 'utf8'
        })
        
        console.log('Query Result:')
        console.log(result)
        
        // Check if user exists
        if (result.includes('(0 rows)')) {
            console.log('\n❌ USER NOT FOUND in auth_identities table')
            console.log('\n💡 SOLUTION: Run the password migration script to create the auth identity:')
            console.log('   node validate-auth-architecture.js')
            return
        }
        
        // Parse the result to check portal assignment
        if (result.includes('tenant')) {
            console.log('\n✅ User is correctly assigned to tenant portal')
        } else {
            console.log('\n❌ User is NOT assigned to tenant portal')
            console.log('\n💡 SOLUTION: Update the portal assignment:')
            console.log(`   psql "postgresql://postgres:zenius@123@localhost:5432/healthai_super_admin" -c "UPDATE auth_identities SET portal = 'tenant' WHERE email = '${email}';"`)
        }
        
        // Check if active
        if (result.includes('f') && result.includes('is_active')) {
            console.log('\n⚠️  User account is INACTIVE')
            console.log('\n💡 SOLUTION: Activate the account:')
            console.log(`   psql "postgresql://postgres:zenius@123@localhost:5432/healthai_super_admin" -c "UPDATE auth_identities SET is_active = true WHERE email = '${email}';"`)
        }
        
        console.log('\n🔧 NEXT STEPS:')
        console.log('1. Ensure tenant portal is running: cd healthai-platform/apps/tenant && npm run dev')
        console.log('2. Ensure auth gateway is running: cd healthai-platform/apps/auth-gateway && npm run dev')
        console.log('3. Test login at: http://localhost:3004')
        console.log(`4. Use credentials: ${email} / [password]`)
        console.log('5. Should redirect to: http://localhost:3001/dashboard')
        
    } catch (error) {
        console.error('❌ Error:', error.message)
        
        if (error.message.includes('psql')) {
            console.log('\n💡 PostgreSQL psql command not found. Alternative check:')
            console.log('1. Connect to database using your preferred tool')
            console.log('2. Run query: SELECT * FROM auth_identities WHERE email = \'pramod.joshi@zeniusit.com\';')
            console.log('3. Verify portal = \'tenant\' and is_active = true')
        }
    }
}

checkUserPortalAssignment().catch(console.error)