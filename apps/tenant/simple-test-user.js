#!/usr/bin/env node

/* eslint-disable no-restricted-syntax -- Test/utility script with hardcoded URLs for development */

/**
 * Simple Test User Creation
 * Creates a test user using direct SQL to avoid Prisma client issues
 */

const bcrypt = require('bcryptjs')
const { Client } = require('pg')

const DATABASE_URL = process.env.DATABASE_URL || "postgresql://postgres:zenius@123@localhost:5432/healthai_tenant_patient_v3?schema=public"

async function createTestUser() {
  console.log('👤 Creating Test User with Direct SQL...')
  
  // Parse the database URL
  const url = new URL(DATABASE_URL)
  
  const client = new Client({
    host: url.hostname,
    port: url.port,
    database: url.pathname.slice(1).split('?')[0], // Remove leading slash and query params
    user: url.username,
    password: url.password,
  })

  try {
    await client.connect()
    console.log('✅ Connected to database')

    // Check if test user already exists
    const existingUser = await client.query(
      'SELECT * FROM "User" WHERE email = $1',
      ['admin@test.com']
    )

    if (existingUser.rows.length > 0) {
      console.log('⚠️  Test user already exists: admin@test.com')
      console.log('   You can use this to login with password: admin123')
      return
    }

    // Create password hash
    const hashedPassword = await bcrypt.hash('admin123', 12)

    // Generate a unique ID (simple approach)
    const userId = 'test_' + Date.now()
    const tenantId = 'test-tenant-' + Date.now()

    // Create test user with direct SQL
    await client.query(`
      INSERT INTO "User" (
        id, email, "firstName", "lastName", role, password, phone, "isActive", "tenantId", "createdAt", "updatedAt"
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW()
      )
    `, [
      userId,
      'admin@test.com',
      'Admin',
      'User',
      'admin',
      hashedPassword,
      '1234567890',
      true,
      tenantId
    ])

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
    console.log('   3. You should be redirected to the dashboard')

  } catch (error) {
    console.error('❌ Error:', error.message)
    
    if (error.message.includes('relation "User" does not exist')) {
      console.log('')
      console.log('💡 The User table might not exist or have a different name.')
      console.log('   Let\'s try to find the correct table name...')
      
      try {
        const tables = await client.query(`
          SELECT table_name 
          FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name ILIKE '%user%'
        `)
        
        console.log('   Available user-related tables:')
        tables.rows.forEach(row => {
          console.log(`   - ${row.table_name}`)
        })
      } catch (e) {
        console.log('   Could not list tables:', e.message)
      }
    }
  } finally {
    await client.end()
  }
}

createTestUser().catch(console.error)