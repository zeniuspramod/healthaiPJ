/**
 * User Authentication Status Checker
 * Helps check user authentication status and provides password reset options
 */

const { PrismaClient } = require('@prisma/client')

// Initialize Prisma clients
const managementDb = new PrismaClient({
  datasourceUrl: process.env.MANAGEMENT_DATABASE_URL
})

async function checkUserAuthStatus(email) {
  console.log(`🔍 Checking authentication status for: ${email}`)
  console.log('=' .repeat(60))

  try {
    // Check AuthIdentity in management database
    console.log('\n1. Checking AuthIdentity in management database...')
    const authIdentity = await managementDb.authIdentity.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        userId: true,
        tenantId: true,
        portal: true,
        role: true,
        isActive: true,
        mfaEnabled: true,
        passwordHash: true, // We'll check if it exists, not show it
        createdAt: true,
        updatedAt: true
      }
    })

    if (!authIdentity) {
      console.log('❌ No AuthIdentity found for this email')
      console.log('\n💡 This user may need to be migrated to the new authentication system')
      return
    }

    console.log('✅ AuthIdentity found:')
    console.log(`   - ID: ${authIdentity.id}`)
    console.log(`   - User ID: ${authIdentity.userId}`)
    console.log(`   - Tenant ID: ${authIdentity.tenantId}`)
    console.log(`   - Portal: ${authIdentity.portal}`)
    console.log(`   - Role: ${authIdentity.role}`)
    console.log(`   - Active: ${authIdentity.isActive}`)
    console.log(`   - MFA Enabled: ${authIdentity.mfaEnabled}`)
    console.log(`   - Has Password: ${authIdentity.passwordHash ? 'Yes' : 'No'}`)
    console.log(`   - Created: ${authIdentity.createdAt}`)
    console.log(`   - Updated: ${authIdentity.updatedAt}`)

    // Check if user can authenticate
    if (!authIdentity.isActive) {
      console.log('\n⚠️  User account is inactive')
    }

    if (!authIdentity.passwordHash) {
      console.log('\n⚠️  User has no password set')
    }

    // Check tenant information
    if (authIdentity.tenantId) {
      console.log('\n2. Checking tenant information...')
      const tenant = await managementDb.tenant.findUnique({
        where: { id: authIdentity.tenantId },
        select: {
          id: true,
          name: true,
          subdomain: true,
          status: true,
          type: true
        }
      })

      if (tenant) {
        console.log('✅ Tenant found:')
        console.log(`   - Name: ${tenant.name}`)
        console.log(`   - Subdomain: ${tenant.subdomain}`)
        console.log(`   - Status: ${tenant.status}`)
        console.log(`   - Type: ${tenant.type}`)
      } else {
        console.log('❌ Tenant not found')
      }
    }

    // Provide next steps
    console.log('\n📋 Next Steps:')
    
    if (!authIdentity.isActive) {
      console.log('1. Activate the user account')
    }
    
    if (!authIdentity.passwordHash) {
      console.log('2. Set a password for the user')
    } else {
      console.log('2. User has a password set - they should be able to login')
      console.log('   If they forgot their password, use the password reset flow')
    }

    if (authIdentity.mfaEnabled) {
      console.log('3. User has MFA enabled - they will need their authenticator app')
    }

    console.log('\n🔐 Password Reset Options:')
    console.log('1. Use the forgot password flow in the application')
    console.log('2. Use the admin password reset script (if available)')
    console.log('3. Manually update the password using AuthIdentityService')

  } catch (error) {
    console.error('❌ Error checking user authentication status:', error)
  } finally {
    await managementDb.$disconnect()
  }
}

// Get email from command line argument or use default
const email = process.argv[2] || 'pramod.joshi@zeniusit.com'

checkUserAuthStatus(email).catch(console.error)