#!/usr/bin/env node

/**
 * Create Test User Script
 * Creates a simple test user for login testing
 */

const bcrypt = require('bcryptjs')

// Simple database connection using the existing tenant portal approach
const { PrismaClient } = require('@prisma/client')

const DATABASE_URL = process.env.DATABASE_URL || "postgresql://postgres:zenius@123@localhost:5432/healthai_tenant_patient_v3?schema=public"

async function createTestUser() {
  console.log('👤 Creating Test User...')
  
  // Use a simple Prisma client configuration
  const prisma = new PrismaClient({
    datasources: {
      db: {
        url: DATABASE_URL
      }
    },
    log: ['error']
  })

  try {
    await prisma.$connect()
    console.log('✅ Connected to database')

    // Check if test user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: 'admin@test.com' }
    })

    if (existingUser) {
      console.log('⚠️  Test user already exists: admin@test.com')
      console.log('   You can use this to login with password: admin123')
      return
    }

    // Create password hash
    const hashedPassword = await bcrypt.hash('admin123', 12)

    // Create test user
    const testUser = await prisma.user.create({
      data: {
        email: 'admin@test.com',
        firstName: 'Admin',
        lastName: 'User',
        role: 'admin',
        password: hashedPassword,
        phone: '1234567890',
        isActive: true,
        tenantId: 'test-tenant-123'
      }
    })

    console.log('✅ Test user created successfully!')
    console.log('')
    console.log('🔑 Login Credentials:')
    console.log('   Email: admin@test.com')
    console.log('   Password: admin123')
    console.log('   Role: admin')
    console.log('')
    console.log('🌐 Now you can:')
    console.log('   1. Open http://localhost:3001')
    console.log('   2. Use the credentials above to login')

  } catch (error) {
    console.error('❌ Error:', error.message)
    
    if (error.message.includes('prisma generate')) {
      console.log('')
      console.log('💡 Fix: The database client needs to be generated.')
      console.log('   This is a known issue with the platform integration.')
      console.log('   The application should still work in the browser.')
    }
  } finally {
    await prisma.$disconnect()
  }
}

createTestUser().catch(console.error)