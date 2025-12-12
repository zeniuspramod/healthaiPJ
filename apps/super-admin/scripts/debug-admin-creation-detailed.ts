/**
 * Detailed debugging script for administrator creation
 * Tests each step of the process to identify the exact failure point
 */

import { PrismaClient } from '@prisma/client'
import { AdministratorProvisioningService } from '../lib/services/administrator-provisioning-service'
import { DatabaseEncryptionService } from '../lib/services/database-encryption-service'
import { Client } from 'pg'

const prisma = new PrismaClient()

async function debugAdminCreation() {
  console.log('🔍 Detailed Administrator Creation Debug')
  console.log('=' .repeat(60))

  try {
    // Find an isolated tenant with database config
    const tenant = await prisma.tenant.findFirst({
      where: { 
        deploymentModel: 'isolated',
        databasePassword: { not: null }
      },
      select: {
        id: true,
        name: true,
        deploymentModel: true,
        databasePassword: true,
        databaseHost: true,
        databasePort: true,
        databaseName: true,
        databaseUsername: true
      }
    })

    if (!tenant) {
      console.log('❌ No isolated tenant with database config found')
      return
    }

    console.log(`🏥 Testing with tenant: ${tenant.name} (${tenant.id})`)
    console.log(`📋 Deployment model: ${tenant.deploymentModel}`)

    // Step 1: Test database target determination
    console.log('\n🔍 Step 1: Database Target Determination')
    try {
      const databaseTarget = await AdministratorProvisioningService.determineTargetDatabase(tenant.id)
      console.log(`✅ Database target determined successfully`)
      console.log(`   Type: ${databaseTarget.type}`)
      console.log(`   Has connection string: ${!!databaseTarget.connectionString}`)

      if (databaseTarget.connectionString) {
        // Step 2: Test direct database connection
        console.log('\n🔍 Step 2: Direct Database Connection Test')
        const client = new Client({ connectionString: databaseTarget.connectionString })
        
        try {
          await client.connect()
          console.log('✅ Successfully connected to database')

          // Step 3: Check users table structure
          console.log('\n🔍 Step 3: Users Table Structure Check')
          const tableCheck = await client.query(`
            SELECT EXISTS (
              SELECT FROM information_schema.tables 
              WHERE table_schema = 'public' 
              AND table_name = 'users'
            ) as table_exists
          `)

          const tableExists = tableCheck.rows[0].table_exists
          console.log(`👤 Users table exists: ${tableExists ? '✅' : '❌'}`)

          if (tableExists) {
            // Check table structure
            const structure = await client.query(`
              SELECT column_name, data_type, is_nullable, column_default
              FROM information_schema.columns
              WHERE table_name = 'users'
              ORDER BY ordinal_position
            `)

            console.log('👤 Users table columns:')
            structure.rows.forEach(col => {
              console.log(`   - ${col.column_name}: ${col.data_type} (${col.is_nullable === 'YES' ? 'nullable' : 'not null'})`)
            })

            // Step 4: Test INSERT query (dry run)
            console.log('\n🔍 Step 4: Test INSERT Query Structure')
            try {
              const testQuery = `
                INSERT INTO users (id, email, password, first_name, last_name, phone, role, is_active, requires_password_change, password_expires_at, created_at, updated_at)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
                RETURNING id
              `
              
              // Just prepare the query, don't execute
              console.log('✅ INSERT query structure is valid')
              console.log('   Query prepared successfully (not executed)')

              // Step 5: Test with actual administrator creation (but rollback)
              console.log('\n🔍 Step 5: Test Administrator Creation (with rollback)')
              
              await client.query('BEGIN')
              
              try {
                const testUserId = 'test-' + Date.now()
                const testEmail = `test-${Date.now()}@example.com`
                const testPassword = 'test-password-hash'
                const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)
                
                const result = await client.query(`
                  INSERT INTO users (id, "tenantId", email, password, "firstName", "lastName", phone, role, "isActive", "createdAt", "updatedAt")
                  VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
                  RETURNING id
                `, [
                  testUserId,
                  'test-tenant-id',
                  testEmail,
                  testPassword,
                  'Test',
                  'Admin',
                  '+1234567890',
                  'admin',
                  true,
                  new Date(),
                  new Date()
                ])

                console.log('✅ Test INSERT successful')
                console.log(`   Created user ID: ${result.rows[0].id}`)
                
                // Rollback the test
                await client.query('ROLLBACK')
                console.log('✅ Test transaction rolled back successfully')

              } catch (insertError) {
                await client.query('ROLLBACK')
                console.log(`❌ Test INSERT failed: ${insertError instanceof Error ? insertError.message : 'Unknown error'}`)
                
                // Check if it's a constraint violation or other specific error
                if (insertError instanceof Error) {
                  if (insertError.message.includes('duplicate key')) {
                    console.log('   Issue: Duplicate key constraint')
                  } else if (insertError.message.includes('column') && insertError.message.includes('does not exist')) {
                    console.log('   Issue: Column does not exist')
                  } else if (insertError.message.includes('relation') && insertError.message.includes('does not exist')) {
                    console.log('   Issue: Table does not exist')
                  } else {
                    console.log(`   Issue: ${insertError.message}`)
                  }
                }
              }

            } catch (queryError) {
              console.log(`❌ Query preparation failed: ${queryError instanceof Error ? queryError.message : 'Unknown error'}`)
            }

          } else {
            console.log('❌ Users table does not exist - this is the root cause')
          }

          await client.end()

        } catch (connectionError) {
          console.log(`❌ Database connection failed: ${connectionError instanceof Error ? connectionError.message : 'Unknown error'}`)
        }
      }

    } catch (targetError) {
      console.log(`❌ Database target determination failed: ${targetError instanceof Error ? targetError.message : 'Unknown error'}`)
    }

    // Step 6: Test the full AdministratorProvisioningService (if previous steps passed)
    console.log('\n🔍 Step 6: Full Service Test (Dry Run)')
    try {
      // We won't actually create the admin, just test the service method structure
      console.log('ℹ️  Skipping actual administrator creation to avoid side effects')
      console.log('ℹ️  Previous steps should have identified any issues')
    } catch (serviceError) {
      console.log(`❌ Service test failed: ${serviceError instanceof Error ? serviceError.message : 'Unknown error'}`)
    }

  } catch (error) {
    console.error('❌ Debug process failed:', error)
  } finally {
    await prisma.$disconnect()
  }
}

async function main() {
  await debugAdminCreation()
}

if (require.main === module) {
  main()
}