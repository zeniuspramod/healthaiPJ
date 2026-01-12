#!/usr/bin/env node

/**
 * Debug Login Issues
 * Checks database connectivity and user authentication
 */

const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

// Database URL from environment
const DATABASE_URL = process.env.DATABASE_URL || "postgresql://postgres:zenius@123@localhost:5432/healthai_tenant_patient_v3?schema=public"

async function debugLogin() {
  console.log('🔍 Debugging Login Issues...')
  console.log('=' .repeat(50))

  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: DATABASE_URL
      }
    }
  })

  try {
    // Test database connection
    console.log('📡 Testing database connection...')
    await prisma.$connect()
    console.log('✅ Database connected successfully')

    // Check if users table exists and has data
    console.log('\n👥 Checking users table...')
    const userCount = await prisma.user.count()
    console.log(`📊 Total users in database: ${userCount}`)

    if (userCount === 0) {
      console.log('❌ No users found in database!')
      console.log('💡 You need to create a test user first')
      
      // Create a test user
      console.log('\n🔧 Creating test user...')
      const hashedPassword = await bcrypt.hash('password123', 12)
      
      const testUser = await prisma.user.create({
        data: {
          email: 'test@healthai.com',
          firstName: 'Test',
          lastName: 'User',
          role: 'admin',
          password: hashedPassword,
          phone: '1234567890',
          isActive: true,
          tenantId: 'test-tenant-123'
        }
      })
      
      console.log('✅ Test user created:')
      console.log(`   Email: ${testUser.email}`)
      console.log(`   Password: password123`)
      console.log(`   Role: ${testUser.role}`)
    } else {
      // List existing users
      console.log('\n📋 Existing users:')
      const users = await prisma.user.findMany({
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          isActive: true,
          tenantId: true,
          password: true
        }
      })

      users.forEach((user, index) => {
        console.log(`   ${index + 1}. ${user.email}`)
        console.log(`      Name: ${user.firstName} ${user.lastName}`)
        console.log(`      Role: ${user.role}`)
        console.log(`      Active: ${user.isActive}`)
        console.log(`      Tenant: ${user.tenantId}`)
        console.log(`      Has Password: ${user.password ? 'Yes' : 'No'}`)
        console.log('')
      })

      // Test password for the first user
      if (users.length > 0 && users[0].password) {
        console.log('🔐 Testing password verification...')
        const testPassword = 'password123' // Common test password
        const isValid = await bcrypt.compare(testPassword, users[0].password)
        console.log(`   Password '${testPassword}' for ${users[0].email}: ${isValid ? '✅ Valid' : '❌ Invalid'}`)
        
        if (!isValid) {
          console.log('💡 Try these common passwords:')
          const commonPasswords = ['password', 'admin', '123456', 'test', 'zenius@123']
          for (const pwd of commonPasswords) {
            const valid = await bcrypt.compare(pwd, users[0].password)
            if (valid) {
              console.log(`   ✅ Password '${pwd}' works for ${users[0].email}`)
              break
            }
          }
        }
      }
    }

    // Check tenant configuration
    console.log('\n🏢 Checking tenant configuration...')
    try {
      const tenants = await prisma.tenantConfig.findMany({
        select: {
          tenantId: true,
          tenantName: true,
          deploymentModel: true
        }
      })
      
      if (tenants.length > 0) {
        console.log('✅ Tenant configurations found:')
        tenants.forEach(tenant => {
          console.log(`   - ${tenant.tenantName} (${tenant.tenantId})`)
        })
      } else {
        console.log('⚠️  No tenant configurations found')
      }
    } catch (error) {
      console.log('⚠️  TenantConfig table might not exist:', error.message)
    }

  } catch (error) {
    console.error('❌ Database error:', error.message)
  } finally {
    await prisma.$disconnect()
  }

  console.log('\n' + '=' .repeat(50))
  console.log('🎯 Next Steps:')
  console.log('1. Use the credentials shown above to test login')
  console.log('2. Open http://localhost:3001 in your browser')
  console.log('3. Check browser console for any JavaScript errors')
  console.log('4. Verify CSS is loading properly')
}

// Run the debug
debugLogin().catch(console.error)