/**
 * User Password Reset Script
 * Safely resets a user's password in the new authentication system
 */

const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

// Initialize Prisma clients
const managementDb = new PrismaClient({
  datasourceUrl: process.env.MANAGEMENT_DATABASE_URL
})

async function resetUserPassword(email, newPassword) {
  console.log(`🔐 Resetting password for: ${email}`)
  console.log('=' .repeat(50))

  try {
    // Check if user exists
    const authIdentity = await managementDb.authIdentity.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        isActive: true,
        portal: true,
        role: true
      }
    })

    if (!authIdentity) {
      console.log('❌ User not found in authentication system')
      return
    }

    if (!authIdentity.isActive) {
      console.log('⚠️  User account is inactive. Activating...')
      await managementDb.authIdentity.update({
        where: { email },
        data: { isActive: true }
      })
    }

    // Hash the new password
    console.log('🔒 Hashing new password...')
    const passwordHash = await bcrypt.hash(newPassword, 12)

    // Update the password
    console.log('💾 Updating password in database...')
    await managementDb.authIdentity.update({
      where: { email },
      data: {
        passwordHash,
        updatedAt: new Date()
      }
    })

    console.log('✅ Password reset successfully!')
    console.log(`   - User: ${email}`)
    console.log(`   - Portal: ${authIdentity.portal}`)
    console.log(`   - Role: ${authIdentity.role}`)
    console.log(`   - New password: ${newPassword}`)
    
    console.log('\n🔐 Security Notes:')
    console.log('- Please share this password securely with the user')
    console.log('- Recommend the user change their password after first login')
    console.log('- Consider enabling MFA for enhanced security')

  } catch (error) {
    console.error('❌ Error resetting password:', error)
  } finally {
    await managementDb.$disconnect()
  }
}

// Get parameters from command line
const email = process.argv[2]
const newPassword = process.argv[3]

if (!email || !newPassword) {
  console.log('Usage: node reset-user-password.js <email> <new-password>')
  console.log('Example: node reset-user-password.js pramod.joshi@zeniusit.com newPassword123!')
  process.exit(1)
}

resetUserPassword(email, newPassword).catch(console.error)